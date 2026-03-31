from fastapi import APIRouter, WebSocket, WebSocketDisconnect, Query
from datetime import datetime
from bson import ObjectId
from jose import JWTError, jwt
from app.core.config import settings
from app.core.database import db
from app.websocket.manager import manager
import json

router = APIRouter(tags=["WebSocket"])

async def get_user_from_token(token: str):
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            return None
        return await db.users.find_one({"_id": user_id})
    except JWTError:
        return None

@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(...)):
    # Authenticate
    user = await get_user_from_token(token)
    if not user or not user.get("couple_space_id"):
        await websocket.close(code=4001, reason="Unauthorized")
        return

    space_id = user["couple_space_id"]
    user_id = user["_id"]

    await manager.connect(websocket, space_id, user_id)

    # Notify partner that user came online
    await manager.send_to_space(space_id, {
        "type": "presence",
        "user_id": user_id,
        "online": True,
    }, exclude_user=user_id)

    try:
        while True:
            raw = await websocket.receive_text()
            data = json.loads(raw)
            msg_type = data.get("type")

            # ── Chat message ──────────────────────────────────
            if msg_type == "chat_message":
                doc = {
                    "_id": str(ObjectId()),
                    "couple_space_id": space_id,
                    "sender_id": user_id,
                    "message_type": data.get("message_type", "text"),
                    "text": data.get("text", ""),
                    "media_url": data.get("media_url"),
                    "reactions": {},
                    "timestamp": datetime.utcnow(),
                }
                await db.messages.insert_one(doc)

                broadcast = {
                    "type": "chat_message",
                    "id": doc["_id"],
                    "sender_id": user_id,
                    "sender_name": user["name"],
                    "message_type": doc["message_type"],
                    "text": doc["text"],
                    "media_url": doc["media_url"],
                    "reactions": {},
                    "timestamp": doc["timestamp"].isoformat(),
                }
                # Send to sender (confirmation) + partner
                await manager.send_to_space(space_id, broadcast)

            # ── Typing indicator ──────────────────────────────
            elif msg_type == "typing":
                await manager.send_to_space(space_id, {
                    "type": "typing",
                    "user_id": user_id,
                    "is_typing": data.get("is_typing", False),
                }, exclude_user=user_id)

            # ── Reaction ──────────────────────────────────────
            elif msg_type == "reaction":
                msg_id = data.get("message_id")
                emoji = data.get("emoji")
                if msg_id and emoji:
                    await db.messages.update_one(
                        {"_id": msg_id},
                        {"$set": {f"reactions.{user_id}": emoji}}
                    )
                    await manager.send_to_space(space_id, {
                        "type": "reaction",
                        "message_id": msg_id,
                        "user_id": user_id,
                        "emoji": emoji,
                    })

            # ── Mood update notification ──────────────────────
            elif msg_type == "mood_update":
                await manager.send_to_space(space_id, {
                    "type": "mood_update",
                    "user_id": user_id,
                    "mood_type": data.get("mood_type"),
                    "note": data.get("note", ""),
                }, exclude_user=user_id)

            # ── WebRTC Signaling ──────────────────────────────
            elif msg_type == "webrtc_offer":
                await manager.send_to_space(space_id, {
                    "type": "webrtc_offer",
                    "from_user": user_id,
                    "from_name": user["name"],
                    "sdp": data.get("sdp"),
                    "call_type": data.get("call_type", "video"),
                }, exclude_user=user_id)

            elif msg_type == "webrtc_answer":
                await manager.send_to_space(space_id, {
                    "type": "webrtc_answer",
                    "from_user": user_id,
                    "sdp": data.get("sdp"),
                }, exclude_user=user_id)

            elif msg_type == "webrtc_ice":
                await manager.send_to_space(space_id, {
                    "type": "webrtc_ice",
                    "from_user": user_id,
                    "candidate": data.get("candidate"),
                    "sdpMLineIndex": data.get("sdpMLineIndex"),
                    "sdpMid": data.get("sdpMid"),
                }, exclude_user=user_id)

            elif msg_type == "webrtc_end":
                await manager.send_to_space(space_id, {
                    "type": "webrtc_end",
                    "from_user": user_id,
                }, exclude_user=user_id)

            elif msg_type == "webrtc_reject":
                await manager.send_to_space(space_id, {
                    "type": "webrtc_reject",
                    "from_user": user_id,
                }, exclude_user=user_id)

    except WebSocketDisconnect:
        manager.disconnect(space_id, user_id)
        await manager.send_to_space(space_id, {
            "type": "presence",
            "user_id": user_id,
            "online": False,
        })
    except Exception as e:
        manager.disconnect(space_id, user_id)
