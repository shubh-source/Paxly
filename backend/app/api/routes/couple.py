from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
import random, string
from app.models.schemas import InviteAccept
from app.core.security import get_current_user
from app.core.database import db

router = APIRouter(prefix="/couple", tags=["Couple"])

def gen_code():
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

@router.post("/invite/generate")
async def generate_invite(cu=Depends(get_current_user)):
    await db.invites.delete_many({"created_by": cu["_id"], "used": False})
    code = gen_code()
    while await db.invites.find_one({"_id": code}):
        code = gen_code()
    await db.invites.insert_one({
        "_id": code,
        "created_by": cu["_id"],
        "used": False,
        "created_at": datetime.utcnow(),
    })
    return {"code": code}

@router.post("/invite/send")
async def send_invite(data: InviteAccept, cu=Depends(get_current_user)):
    code = data.code.strip().upper()
    if cu.get("couple_space_id"):
        raise HTTPException(400, "You are already connected with a partner.")
    invite = await db.invites.find_one({"_id": code})
    if not invite:
        raise HTTPException(400, "Invalid invite code.")
    if invite["used"]:
        raise HTTPException(400, "This invite has already been used.")
    if invite["created_by"] == cu["_id"]:
        raise HTTPException(400, "You cannot link with yourself.")
    target_user = await db.users.find_one({"_id": invite["created_by"]})
    if not target_user:
        raise HTTPException(400, "User not found.")
    if target_user.get("couple_space_id"):
        raise HTTPException(400, "This user is already connected with someone.")

    # Check mutual: did target already send a link to me?
    target_pending = target_user.get("pending_link")
    if target_pending and target_pending.get("target_id") == cu["_id"]:
        # MUTUAL MATCH - create couple space
        space_id = str(ObjectId())
        await db.couple_spaces.insert_one({
            "_id": space_id,
            "user1_id": invite["created_by"],
            "user2_id": cu["_id"],
            "created_at": datetime.utcnow(),
        })
        for uid, pid in [(invite["created_by"], cu["_id"]), (cu["_id"], invite["created_by"])]:
            await db.users.update_one(
                {"_id": uid},
                {"$set": {"couple_space_id": space_id, "partner_id": pid},
                 "$unset": {"pending_link": ""}}
            )
        await db.invites.update_one({"_id": code}, {"$set": {"used": True}})
        return {
            "status": "connected",
            "couple_space_id": space_id,
            "message": "Connected successfully!"
        }
    else:
        # One-sided — store pending
        await db.users.update_one(
            {"_id": cu["_id"]},
            {"$set": {"pending_link": {
                "code": code,
                "target_id": invite["created_by"],
                "target_name": target_user["name"],
                "sent_at": datetime.utcnow(),
            }}}
        )
        return {
            "status": "waiting",
            "target_name": target_user["name"],
            "message": f"Waiting for {target_user['name']} to enter your code."
        }

@router.get("/link-status")
async def link_status(cu=Depends(get_current_user)):
    fresh = await db.users.find_one({"_id": cu["_id"]})
    if fresh.get("couple_space_id"):
        partner = await db.users.find_one({"_id": fresh["partner_id"]})
        return {
            "status": "connected",
            "couple_space_id": fresh["couple_space_id"],
            "partner_name": partner["name"] if partner else "Partner"
        }
    pending = fresh.get("pending_link")
    if pending:
        return {
            "status": "waiting",
            "target_name": pending.get("target_name", "your partner"),
        }
    return {"status": "idle"}

@router.delete("/pending-link")
async def cancel_link(cu=Depends(get_current_user)):
    await db.users.update_one({"_id": cu["_id"]}, {"$unset": {"pending_link": ""}})
    return {"ok": True}

@router.get("/space")
async def get_space(cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(404, "No couple space found.")
    space = await db.couple_spaces.find_one({"_id": cu["couple_space_id"]})
    partner = await db.users.find_one({"_id": cu["partner_id"]})
    return {
        "space_id": cu["couple_space_id"],
        "created_at": space["created_at"],
        "partner": {
            "id": partner["_id"],
            "name": partner["name"],
            "email": partner["email"],
        } if partner else None
    }