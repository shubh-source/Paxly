from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import db
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/notes", tags=["Notes"])

class NoteCreate(BaseModel):
    content: str
    mood: Optional[str] = "💌"
    scheduled_for: Optional[str] = None  # ISO date string

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

@router.post("/")
async def create_note(data: NoteCreate, cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected with a partner.")
    note = {
        "couple_space_id": cu["couple_space_id"],
        "from_id": cu["_id"],
        "from_name": cu["name"],
        "content": data.content,
        "mood": data.mood,
        "scheduled_for": data.scheduled_for,
        "read": False,
        "created_at": datetime.utcnow(),
    }
    result = await db.notes.insert_one(note)
    note["id"] = str(result.inserted_id)
    return note

@router.get("/")
async def get_notes(cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    docs = await db.notes.find(
        {"couple_space_id": cu["couple_space_id"]}
    ).sort("created_at", -1).limit(50).to_list(50)
    return [serialize(d) for d in docs]

@router.put("/{note_id}/read")
async def mark_read(note_id: str, cu=Depends(get_current_user)):
    await db.notes.update_one({"_id": ObjectId(note_id)}, {"$set": {"read": True}})
    return {"ok": True}

@router.delete("/{note_id}")
async def delete_note(note_id: str, cu=Depends(get_current_user)):
    await db.notes.delete_one({"_id": ObjectId(note_id), "from_id": cu["_id"]})
    return {"ok": True}
