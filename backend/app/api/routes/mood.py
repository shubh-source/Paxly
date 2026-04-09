from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.models.schemas import MoodCreate, MoodOut
from app.models.orm import User, Mood
from app.core.security import get_current_user
from app.core.database import get_db

router = APIRouter(prefix="/mood", tags=["Mood"])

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
