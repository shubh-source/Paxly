from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import db
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/bucket", tags=["Bucket"])

class BucketCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    emoji: Optional[str] = "🎯"
    category: Optional[str] = "adventure"

class BucketUpdate(BaseModel):
    completed: bool

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

@router.post("/")
async def create_item(data: BucketCreate, cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    doc = {
        "couple_space_id": cu["couple_space_id"],
        "created_by": cu["_id"],
        "created_by_name": cu["name"],
        "title": data.title,
        "description": data.description,
        "emoji": data.emoji,
        "category": data.category,
        "completed": False,
        "completed_at": None,
        "created_at": datetime.utcnow(),
    }
    result = await db.bucket_list.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@router.get("/")
async def get_items(cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    docs = await db.bucket_list.find(
        {"couple_space_id": cu["couple_space_id"]}
    ).sort("created_at", -1).to_list(100)
    return [serialize(d) for d in docs]

@router.put("/{item_id}")
async def toggle_item(item_id: str, data: BucketUpdate, cu=Depends(get_current_user)):
    update = {"completed": data.completed, "completed_at": datetime.utcnow() if data.completed else None}
    await db.bucket_list.update_one({"_id": ObjectId(item_id)}, {"$set": update})
    return {"ok": True}

@router.delete("/{item_id}")
async def delete_item(item_id: str, cu=Depends(get_current_user)):
    await db.bucket_list.delete_one({"_id": ObjectId(item_id)})
    return {"ok": True}
