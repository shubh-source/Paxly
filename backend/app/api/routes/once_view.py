from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from app.core.database import get_db
from app.core.security import get_current_user
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import os, shutil, secrets

router = APIRouter(prefix="/once-view", tags=["once-view"])

ONCE_VIEW_DIR = "./media/once_view"
os.makedirs(ONCE_VIEW_DIR, exist_ok=True)

# ── MODELS ──────────────────────────────────────────────
class OnceViewTextRequest(BaseModel):
    content: str
    message_type: str = "text"  # text / image

class CaptureAttemptRequest(BaseModel):
    message_id: str

# ── SEND ONCE VIEW MESSAGE ────────────────────────────────
@router.post("/send")
async def send_once_view(
    req: OnceViewTextRequest,
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """Send a once-view text message."""
    # Partner dhundho
    couple = await db.couples.find_one({
        "$or": [
            {"user1_id": str(current_user["_id"])},
            {"user2_id": str(current_user["_id"])}
        ]
    })
    if not couple:
        raise HTTPException(400, "No partner linked.")

    partner_id = couple["user2_id"] if str(current_user["_id"]) == couple["user1_id"] else couple["user1_id"]

    message_id = secrets.token_hex(16)

    await db.once_view_messages.insert_one({
        "message_id": message_id,
        "sender_id": str(current_user["_id"]),
        "sender_name": current_user.get("name", "Partner"),
        "receiver_id": partner_id,
        "content": req.content,
        "message_type": req.message_type,
        "viewed": False,
        "capture_attempted": False,
        "created_at": datetime.utcnow(),
        "viewed_at": None,
    })

    # Partner ko notify karo
    from app.websocket.manager import manager
    await manager.send_to_user(partner_id, {
        "type": "once_view_incoming",
        "message_id": message_id,
        "sender_name": current_user.get("name", "Partner"),
        "message": f"{current_user.get('name', 'Partner')} sent you a once-view message 👁️",
    })

    return {"status": "sent", "message_id": message_id}


# ── SEND ONCE VIEW IMAGE ──────────────────────────────────
@router.post("/send-image")
async def send_once_view_image(
    file: UploadFile = File(...),
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """Send a once-view image message."""
    couple = await db.couples.find_one({
        "$or": [
            {"user1_id": str(current_user["_id"])},
            {"user2_id": str(current_user["_id"])}
        ]
    })
    if not couple:
        raise HTTPException(400, "No partner linked.")

    partner_id = couple["user2_id"] if str(current_user["_id"]) == couple["user1_id"] else couple["user1_id"]

    message_id = secrets.token_hex(16)
    filename = f"{message_id}.jpg"
    filepath = os.path.join(ONCE_VIEW_DIR, filename)

    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    await db.once_view_messages.insert_one({
        "message_id": message_id,
        "sender_id": str(current_user["_id"]),
        "sender_name": current_user.get("name", "Partner"),
        "receiver_id": partner_id,
        "content": filename,
        "message_type": "image",
        "viewed": False,
        "capture_attempted": False,
        "created_at": datetime.utcnow(),
        "viewed_at": None,
    })

    from app.websocket.manager import manager
    await manager.send_to_user(partner_id, {
        "type": "once_view_incoming",
        "message_id": message_id,
        "sender_name": current_user.get("name", "Partner"),
        "message": f"{current_user.get('name', 'Partner')} sent you a once-view photo 📸",
    })

    return {"status": "sent", "message_id": message_id}


# ── VIEW MESSAGE ─────────────────────────────────────────
@router.get("/view/{message_id}")
async def view_once_message(
    message_id: str,
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """View a once-view message — sirf ek baar."""
    msg = await db.once_view_messages.find_one({"message_id": message_id})

    if not msg:
        raise HTTPException(404, "Message not found or already viewed.")

    # Sirf receiver dekh sakta hai
    if msg["receiver_id"] != str(current_user["_id"]):
        raise HTTPException(403, "Not your message.")

    # Already viewed?
    if msg["viewed"]:
        raise HTTPException(410, "This message has already been viewed and is gone forever.")

    # Mark as viewed + delete content
    await db.once_view_messages.update_one(
        {"message_id": message_id},
        {"$set": {
            "viewed": True,
            "viewed_at": datetime.utcnow(),
            "content": "[viewed]",  # Content wipe
        }}
    )

    # Agar image hai → file delete karo
    if msg["message_type"] == "image":
        filepath = os.path.join(ONCE_VIEW_DIR, msg["content"])
        if os.path.exists(filepath):
            os.remove(filepath)

    # Sender ko notify karo — message dekha gaya
    from app.websocket.manager import manager
    await manager.send_to_user(msg["sender_id"], {
        "type": "once_view_seen",
        "message_id": message_id,
        "message": f"{current_user.get('name', 'Partner')} viewed your once-view message 👁️",
    })

    return {
        "status": "ok",
        "content": msg["content"],
        "message_type": msg["message_type"],
        "sender_name": msg["sender_name"],
    }


# ── CAPTURE ATTEMPT DETECTED ──────────────────────────────
@router.post("/capture-attempt")
async def capture_attempt(
    req: CaptureAttemptRequest,
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """
    Front camera ne flash/brightness detect kiya →
    message instantly delete + sender ko alert.
    """
    msg = await db.once_view_messages.find_one({"message_id": req.message_id})
    if not msg:
        raise HTTPException(404, "Message not found.")

    # Mark capture attempted
    await db.once_view_messages.update_one(
        {"message_id": req.message_id},
        {"$set": {
            "capture_attempted": True,
            "capture_attempted_at": datetime.utcnow(),
            "content": "[capture attempted — deleted]",
        }}
    )

    # Image delete karo immediately
    if msg["message_type"] == "image":
        filepath = os.path.join(ONCE_VIEW_DIR, msg["content"])
        if os.path.exists(filepath):
            os.remove(filepath)

    # Sender ko alert bhejo
    from app.websocket.manager import manager
    await manager.send_to_user(msg["sender_id"], {
        "type": "capture_attempt_alert",
        "message_id": req.message_id,
        "message": f"⚠️ {current_user.get('name', 'Partner')} tried to capture your once-view message!",
        "timestamp": datetime.utcnow().isoformat(),
    })

    return {"status": "deleted", "message": "Message deleted due to capture attempt."}


# ── GET PENDING MESSAGES ──────────────────────────────────
@router.get("/pending")
async def get_pending(
    db=Depends(get_db),
    current_user=Depends(get_current_user)
):
    """Apne liye pending once-view messages dekho."""
    msgs = await db.once_view_messages.find({
        "receiver_id": str(current_user["_id"]),
        "viewed": False,
        "capture_attempted": False,
    }).to_list(20)

    result = []
    for m in msgs:
        result.append({
            "message_id": m["message_id"],
            "sender_name": m["sender_name"],
            "message_type": m["message_type"],
            "created_at": m["created_at"].isoformat(),
        })

    return result