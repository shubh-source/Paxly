from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from app.core.database import get_db
from app.core.security import get_current_user
from pydantic import BaseModel
from datetime import datetime, timedelta
import pyotp, secrets, os, shutil

router = APIRouter(prefix="/security", tags=["security"])

# ── MODELS ──────────────────────────────────────────────
class DeviceCheckRequest(BaseModel):
    device_id: str

class OTPVerifyRequest(BaseModel):
    device_id: str
    otp: str

class OTPRespondRequest(BaseModel):
    request_id: str
    action: str  # "allow" or "deny"

class PINSetRequest(BaseModel):
    pin: str

class PINVerifyRequest(BaseModel):
    pin: str

class AutoLockRequest(BaseModel):
    seconds: int  # 15, 30, 60, 120

# ── DEVICE BINDING ───────────────────────────────────────

@router.post("/device/check")
async def check_device(req: DeviceCheckRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """
    Check karo device kisi aur account se bind toh nahi hai.
    Agar hai → block.
    Agar nahi → bind kar do current user se.
    """
    device_id = req.device_id
    user_id = str(current_user["_id"])

    # Check: kya ye device_id kisi DUSRE user ke paas hai?
    existing = await db.users.find_one({
        "device_id": device_id,
        "_id": {"$ne": current_user["_id"]}
    })

    if existing:
        raise HTTPException(
            status_code=403,
            detail="This device is already permanently linked to another account."
        )

    # Agar current user ka device_id set nahi hai → set karo
    if not current_user.get("device_id"):
        await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$set": {"device_id": device_id, "device_bound_at": datetime.utcnow()}}
        )
        return {"status": "bound", "message": "Device successfully linked to your account."}

    # Agar same device → allow
    if current_user.get("device_id") == device_id:
        return {"status": "ok", "message": "Device recognized."}

    # Naya device detected → Partner OTP flow start karo
    return {"status": "new_device", "message": "New device detected. Partner OTP required."}


# ── PARTNER GUARD OTP ────────────────────────────────────

@router.post("/device/request-otp")
async def request_otp(req: DeviceCheckRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """
    Naye device se login karne ki request → Partner ke paas OTP jaata hai.
    """
    # Partner dhundho
    couple = await db.couples.find_one({
        "$or": [
            {"user1_id": str(current_user["_id"])},
            {"user2_id": str(current_user["_id"])}
        ]
    })

    if not couple:
        raise HTTPException(400, "No partner linked yet.")

    partner_id = couple["user2_id"] if str(current_user["_id"]) == couple["user1_id"] else couple["user1_id"]

    # OTP generate karo (6 digit, 10 min valid)
    otp = str(secrets.randbelow(900000) + 100000)
    request_id = secrets.token_hex(16)

    await db.device_otp_requests.insert_one({
        "request_id": request_id,
        "requester_id": str(current_user["_id"]),
        "requester_name": current_user.get("name", "Your partner"),
        "partner_id": partner_id,
        "device_id": req.device_id,
        "otp": otp,
        "status": "pending",  # pending / allowed / denied
        "created_at": datetime.utcnow(),
        "expires_at": datetime.utcnow() + timedelta(minutes=10)
    })

    # Partner ko notification bhejo (WebSocket se)
    from app.websocket.manager import manager
    await manager.send_to_user(partner_id, {
        "type": "partner_guard",
        "request_id": request_id,
        "message": f"{current_user.get('name', 'Your partner')} is trying to login on a new device.",
        "otp": otp  # Partner ke app mein dikhega
    })

    return {
        "status": "otp_sent",
        "request_id": request_id,
        "message": "OTP sent to your partner. Ask them to check the app."
    }


@router.post("/device/partner-respond")
async def partner_respond(req: OTPRespondRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """
    Partner Allow ya Deny kare.
    """
    otp_req = await db.device_otp_requests.find_one({"request_id": req.request_id})

    if not otp_req:
        raise HTTPException(404, "Request not found.")

    if str(current_user["_id"]) != otp_req["partner_id"]:
        raise HTTPException(403, "Only the partner can respond.")

    if otp_req["expires_at"] < datetime.utcnow():
        raise HTTPException(400, "OTP request expired.")

    if req.action == "allow":
        await db.device_otp_requests.update_one(
            {"request_id": req.request_id},
            {"$set": {"status": "allowed"}}
        )
        # Requester ka device bind karo
        await db.users.update_one(
            {"_id": otp_req["requester_id"]},
            {"$set": {"device_id": otp_req["device_id"], "device_bound_at": datetime.utcnow()}}
        )
        # Requester ko notify karo
        from app.websocket.manager import manager
        await manager.send_to_user(otp_req["requester_id"], {
            "type": "device_approved",
            "message": "Your partner approved the new device login!"
        })
        return {"status": "allowed"}

    elif req.action == "deny":
        await db.device_otp_requests.update_one(
            {"request_id": req.request_id},
            {"$set": {"status": "denied"}}
        )
        from app.websocket.manager import manager
        await manager.send_to_user(otp_req["requester_id"], {
            "type": "device_denied",
            "message": "Your partner denied the new device login."
        })
        return {"status": "denied"}

    raise HTTPException(400, "Invalid action. Use 'allow' or 'deny'.")


@router.get("/device/check-status/{request_id}")
async def check_otp_status(request_id: str, db=Depends(get_db), current_user=Depends(get_current_user)):
    """
    Requester poll kare — partner ne allow kiya ya deny?
    """
    otp_req = await db.device_otp_requests.find_one({"request_id": request_id})
    if not otp_req:
        raise HTTPException(404, "Request not found.")
    return {"status": otp_req["status"]}


# ── APP LOCK PIN ─────────────────────────────────────────

@router.post("/pin/set")
async def set_pin(req: PINSetRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """PIN set karo."""
    import hashlib
    pin_hash = hashlib.sha256(req.pin.encode()).hexdigest()
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"app_pin": pin_hash, "pin_set_at": datetime.utcnow()}}
    )
    return {"status": "ok", "message": "PIN set successfully."}


@router.post("/pin/verify")
async def verify_pin(req: PINVerifyRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """PIN verify karo. 3 baar galat → intruder flag."""
    import hashlib
    pin_hash = hashlib.sha256(req.pin.encode()).hexdigest()

    if current_user.get("app_pin") != pin_hash:
        # Failed attempts track karo
        failed = current_user.get("pin_failed_attempts", 0) + 1
        await db.users.update_one(
            {"_id": current_user["_id"]},
            {"$set": {"pin_failed_attempts": failed}}
        )

        if failed >= 3:
            # Reset counter + intruder selfie trigger
            await db.users.update_one(
                {"_id": current_user["_id"]},
                {"$set": {"pin_failed_attempts": 0, "intruder_trigger": True}}
            )
            return {"status": "wrong", "trigger_selfie": True, "message": "Too many attempts!"}

        return {"status": "wrong", "attempts_left": 3 - failed}

    # Sahi PIN → reset counter
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"pin_failed_attempts": 0, "intruder_trigger": False}}
    )
    return {"status": "ok", "message": "PIN correct."}


# ── AUTO LOCK SETTINGS ───────────────────────────────────

@router.post("/autolock/set")
async def set_autolock(req: AutoLockRequest, db=Depends(get_db), current_user=Depends(get_current_user)):
    """Auto lock time set karo."""
    await db.users.update_one(
        {"_id": current_user["_id"]},
        {"$set": {"auto_lock_seconds": req.seconds}}
    )
    return {"status": "ok", "auto_lock_seconds": req.seconds}


@router.get("/autolock/get")
async def get_autolock(db=Depends(get_db), current_user=Depends(get_current_user)):
    return {"auto_lock_seconds": current_user.get("auto_lock_seconds", 30)}


# ── INTRUDER SELFIE ──────────────────────────────────────

INTRUDER_DIR = "./media/intruder"
os.makedirs(INTRUDER_DIR, exist_ok=True)

@router.post("/intruder/upload")
async def upload_intruder_selfie(
    file: UploadFile = File(...),
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """
    React Native se silent selfie aayegi → save karo → partner ko bhejo.
    """
    filename = f"{current_user['_id']}_{int(datetime.utcnow().timestamp())}.jpg"
    filepath = os.path.join(INTRUDER_DIR, filename)

    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    # DB mein save karo
    await db.intruder_logs.insert_one({
        "user_id": str(current_user["_id"]),
        "photo": filename,
        "timestamp": datetime.utcnow()
    })

    # Partner dhundho aur notify karo
    couple = await db.couples.find_one({
        "$or": [
            {"user1_id": str(current_user["_id"])},
            {"user2_id": str(current_user["_id"])}
        ]
    })

    if couple:
        partner_id = couple["user2_id"] if str(current_user["_id"]) == couple["user1_id"] else couple["user1_id"]
        from app.websocket.manager import manager
        await manager.send_to_user(partner_id, {
            "type": "intruder_alert",
            "message": "⚠️ Someone tried to open your partner's app 3 times!",
            "photo_url": f"/api/security/intruder/photo/{filename}",
            "timestamp": datetime.utcnow().isoformat()
        })

    return {"status": "ok", "message": "Intruder photo saved and partner notified."}


@router.get("/intruder/photo/{filename}")
async def get_intruder_photo(filename: str, current_user=Depends(get_current_user)):
    """Intruder photo serve karo."""
    from fastapi.responses import FileResponse
    filepath = os.path.join(INTRUDER_DIR, filename)
    if not os.path.exists(filepath):
        raise HTTPException(404, "Photo not found.")
    return FileResponse(filepath)


@router.get("/intruder/logs")
async def get_intruder_logs(db=Depends(get_db), current_user=Depends(get_current_user)):
    """Apne ya partner ke intruder logs dekho."""
    couple = await db.couples.find_one({
        "$or": [
            {"user1_id": str(current_user["_id"])},
            {"user2_id": str(current_user["_id"])}
        ]
    })

    user_ids = [str(current_user["_id"])]
    if couple:
        partner_id = couple["user2_id"] if str(current_user["_id"]) == couple["user1_id"] else couple["user1_id"]
        user_ids.append(partner_id)

    logs = await db.intruder_logs.find(
        {"user_id": {"$in": user_ids}}
    ).sort("timestamp", -1).limit(20).to_list(20)

    for log in logs:
        log["_id"] = str(log["_id"])
        log["photo_url"] = f"/api/security/intruder/photo/{log['photo']}"

    return logs