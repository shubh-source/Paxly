from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime, date
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import db
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/dates", tags=["Dates"])

class DateCreate(BaseModel):
    title: str
    date: str  # YYYY-MM-DD
    emoji: Optional[str] = "📅"
    note: Optional[str] = ""
    recurring: Optional[bool] = True  # yearly

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

@router.post("/")
async def create_date(data: DateCreate, cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    doc = {
        "couple_space_id": cu["couple_space_id"],
        "created_by": cu["_id"],
        "title": data.title,
        "date": data.date,
        "emoji": data.emoji,
        "note": data.note,
        "recurring": data.recurring,
        "created_at": datetime.utcnow(),
    }
    result = await db.important_dates.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@router.get("/")
async def get_dates(cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    docs = await db.important_dates.find(
        {"couple_space_id": cu["couple_space_id"]}
    ).sort("date", 1).to_list(100)
    return [serialize(d) for d in docs]

@router.delete("/{date_id}")
async def delete_date(date_id: str, cu=Depends(get_current_user)):
    await db.important_dates.delete_one({"_id": ObjectId(date_id)})
    return {"ok": True}
