from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from datetime import datetime
from bson import ObjectId
import aiofiles, os, uuid
from app.models.schemas import ReactionAdd, MessageOut
from app.core.security import get_current_user
from app.core.database import db
from app.core.config import settings

router = APIRouter(prefix="/chat", tags=["Chat"])

def ensure_space(cu):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "No couple space. Connect with partner first.")
    return cu["couple_space_id"]

def fmt_msg(m: dict, sender_name: str) -> dict:
    return {
        "id": str(m["_id"]),
        "sender_id": m["sender_id"],
        "sender_name": sender_name,
        "message_type": m.get("message_type", "text"),
        "text": m.get("text", ""),
        "media_url": m.get("media_url"),
        "reactions": m.get("reactions", {}),
        "timestamp": m["timestamp"].isoformat(),
    }

@router.get("/messages")
async def get_messages(skip: int = 0, limit: int = 50, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    cursor = db.messages.find(
        {"couple_space_id": space_id},
        sort=[("timestamp", -1)],
    ).skip(skip).limit(limit)
    msgs = await cursor.to_list(limit)
    msgs.reverse()

    # Get user names
    users_cache = {}
    result = []
    for m in msgs:
        sid = m["sender_id"]
        if sid not in users_cache:
            u = await db.users.find_one({"_id": sid})
            users_cache[sid] = u["name"] if u else "Unknown"
        result.append(fmt_msg(m, users_cache[sid]))
    return result

@router.post("/upload-media")
async def upload_media(file: UploadFile = File(...), cu=Depends(get_current_user)):
    ensure_space(cu)
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "gif", "webp", "mp4", "mp3", "m4a", "ogg"]:
        raise HTTPException(400, "File type not allowed.")
    size = 0
    filename = f"{uuid.uuid4()}.{ext}"
    path = os.path.join(settings.MEDIA_DIR, "chat", filename)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    async with aiofiles.open(path, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            size += len(chunk)
            if size > settings.MAX_FILE_SIZE_MB * 1024 * 1024:
                raise HTTPException(400, f"File too large. Max {settings.MAX_FILE_SIZE_MB}MB.")
            await f.write(chunk)
    url = f"{settings.BACKEND_URL}/media/chat/{filename}"
    return {"media_url": url, "filename": filename}

@router.post("/messages/{message_id}/react")
async def react(message_id: str, data: ReactionAdd, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    msg = await db.messages.find_one({"_id": message_id, "couple_space_id": space_id})
    if not msg:
        raise HTTPException(404, "Message not found.")
    await db.messages.update_one(
        {"_id": message_id},
        {"$set": {f"reactions.{cu['_id']}": data.emoji}}
    )
    return {"ok": True}

@router.delete("/messages/{message_id}/react")
async def remove_reaction(message_id: str, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    await db.messages.update_one(
        {"_id": message_id, "couple_space_id": space_id},
        {"$unset": {f"reactions.{cu['_id']}": ""}}
    )
    return {"ok": True}
