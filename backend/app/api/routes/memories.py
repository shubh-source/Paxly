from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from datetime import datetime
from bson import ObjectId
from typing import Optional
import aiofiles, os, uuid
from app.models.schemas import MemoryCreate
from app.core.security import get_current_user
from app.core.database import db
from app.core.config import settings

router = APIRouter(prefix="/memories", tags=["Memories"])

def ensure_space(cu):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "No couple space.")
    return cu["couple_space_id"]

def fmt(m, name):
    return {
        "id": str(m["_id"]),
        "title": m["title"],
        "description": m.get("description", ""),
        "image_url": m.get("image_url"),
        "date": m["date"],
        "created_by": m["created_by"],
        "created_by_name": name,
        "created_at": m["created_at"].isoformat(),
    }

@router.get("/")
async def list_memories(cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    cursor = db.memories.find({"couple_space_id": space_id}, sort=[("date", -1)])
    mems = await cursor.to_list(100)
    result = []
    cache = {}
    for m in mems:
        uid = m["created_by"]
        if uid not in cache:
            u = await db.users.find_one({"_id": uid})
            cache[uid] = u["name"] if u else "Unknown"
        result.append(fmt(m, cache[uid]))
    return result

@router.post("/")
async def create_memory(
    title: str = Form(...),
    description: str = Form(""),
    date: str = Form(...),
    image: Optional[UploadFile] = File(None),
    cu=Depends(get_current_user)
):
    space_id = ensure_space(cu)
    image_url = None

    if image:
        ext = image.filename.split(".")[-1].lower()
        if ext not in ["jpg", "jpeg", "png", "webp"]:
            raise HTTPException(400, "Only image files allowed.")
        filename = f"{uuid.uuid4()}.{ext}"
        path = os.path.join(settings.MEDIA_DIR, "memories", filename)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        async with aiofiles.open(path, "wb") as f:
            content = await image.read()
            await f.write(content)
        image_url = f"{settings.BACKEND_URL}/media/memories/{filename}"

    doc = {
        "_id": str(ObjectId()),
        "couple_space_id": space_id,
        "title": title.strip(),
        "description": description.strip(),
        "image_url": image_url,
        "date": date,
        "created_by": cu["_id"],
        "created_at": datetime.utcnow(),
    }
    await db.memories.insert_one(doc)
    return fmt(doc, cu["name"])

@router.delete("/{memory_id}")
async def delete_memory(memory_id: str, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    result = await db.memories.delete_one({"_id": memory_id, "couple_space_id": space_id})
    if result.deleted_count == 0:
        raise HTTPException(404, "Memory not found.")
    return {"ok": True}
