from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.models.schemas import MoodCreate
from app.core.security import get_current_user
from app.core.database import db

router = APIRouter(prefix="/mood", tags=["Mood"])

VALID_MOODS = {"happy", "calm", "neutral", "low", "support"}

def ensure_space(cu):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "No couple space.")
    return cu["couple_space_id"]

def fmt(m, name):
    return {
        "id": str(m["_id"]),
        "user_id": m["user_id"],
        "user_name": name,
        "mood_type": m["mood_type"],
        "note": m.get("note", ""),
        "date": m["date"],
        "timestamp": m["timestamp"].isoformat(),
    }

@router.post("/")
async def submit_mood(data: MoodCreate, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    if data.mood_type not in VALID_MOODS:
        raise HTTPException(400, f"Invalid mood. Must be one of: {VALID_MOODS}")
    today = datetime.utcnow().strftime("%Y-%m-%d")
    doc = {
        "_id": str(ObjectId()),
        "couple_space_id": space_id,
        "user_id": cu["_id"],
        "mood_type": data.mood_type,
        "note": data.note or "",
        "date": today,
        "timestamp": datetime.utcnow(),
    }
    await db.moods.insert_one(doc)
    return fmt(doc, cu["name"])

@router.get("/today")
async def today_moods(cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    today = datetime.utcnow().strftime("%Y-%m-%d")
    cursor = db.moods.find({"couple_space_id": space_id, "date": today})
    moods = await cursor.to_list(10)
    result = []
    for m in moods:
        user = await db.users.find_one({"_id": m["user_id"]})
        result.append(fmt(m, user["name"] if user else "Unknown"))
    return result

@router.get("/history")
async def mood_history(limit: int = 30, cu=Depends(get_current_user)):
    space_id = ensure_space(cu)
    cursor = db.moods.find(
        {"couple_space_id": space_id},
        sort=[("timestamp", -1)]
    ).limit(limit)
    moods = await cursor.to_list(limit)
    result = []
    cache = {}
    for m in moods:
        uid = m["user_id"]
        if uid not in cache:
            u = await db.users.find_one({"_id": uid})
            cache[uid] = u["name"] if u else "Unknown"
        result.append(fmt(m, cache[uid]))
    return result
