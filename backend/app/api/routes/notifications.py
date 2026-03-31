from fastapi import APIRouter, HTTPException, Depends
from datetime import datetime
from bson import ObjectId
from app.core.security import get_current_user
from app.core.database import db
from pydantic import BaseModel
from typing import Optional

router = APIRouter(prefix="/notifications", tags=["Notifications"])

class PushSubscription(BaseModel):
    endpoint: str
    keys: dict

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

@router.post("/subscribe")
async def subscribe(data: PushSubscription, cu=Depends(get_current_user)):
    await db.push_subscriptions.update_one(
        {"user_id": cu["_id"]},
        {"$set": {
            "user_id": cu["_id"],
            "endpoint": data.endpoint,
            "keys": data.keys,
            "updated_at": datetime.utcnow()
        }},
        upsert=True
    )
    return {"ok": True}

@router.get("/")
async def get_notifications(cu=Depends(get_current_user)):
    docs = await db.notifications.find(
        {"user_id": cu["_id"]}
    ).sort("created_at", -1).limit(30).to_list(30)
    return [serialize(d) for d in docs]

@router.put("/{notif_id}/read")
async def mark_read(notif_id: str, cu=Depends(get_current_user)):
    await db.notifications.update_one(
        {"_id": ObjectId(notif_id)}, {"$set": {"read": True}}
    )
    return {"ok": True}

@router.put("/read-all")
async def mark_all_read(cu=Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": cu["_id"], "read": False}, {"$set": {"read": True}}
    )
    return {"ok": True}
