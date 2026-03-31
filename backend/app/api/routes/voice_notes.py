from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from datetime import datetime
from bson import ObjectId
import os, uuid, shutil
from app.core.security import get_current_user
from app.core.database import db

router = APIRouter(prefix="/voice-notes", tags=["VoiceNotes"])

VOICE_DIR = "./media/voice"
os.makedirs(VOICE_DIR, exist_ok=True)

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

@router.post("/upload")
async def upload_voice(file: UploadFile = File(...), cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    
    ext = file.filename.split(".")[-1] if "." in file.filename else "webm"
    filename = f"{uuid.uuid4()}.{ext}"
    filepath = os.path.join(VOICE_DIR, filename)
    
    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    # Get file size for duration estimate
    size = os.path.getsize(filepath)
    
    doc = {
        "couple_space_id": cu["couple_space_id"],
        "from_id": cu["_id"],
        "from_name": cu["name"],
        "filename": filename,
        "url": f"/media/voice/{filename}",
        "size": size,
        "created_at": datetime.utcnow(),
    }
    result = await db.voice_notes.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@router.get("/")
async def get_voice_notes(cu=Depends(get_current_user)):
    if not cu.get("couple_space_id"):
        raise HTTPException(403, "Not connected.")
    docs = await db.voice_notes.find(
        {"couple_space_id": cu["couple_space_id"]}
    ).sort("created_at", -1).to_list(100)
    return [serialize(d) for d in docs]

@router.delete("/{note_id}")
async def delete_voice_note(note_id: str, cu=Depends(get_current_user)):
    doc = await db.voice_notes.find_one({"_id": ObjectId(note_id)})
    if doc and doc["from_id"] == cu["_id"]:
        # Delete file
        try:
            os.remove(os.path.join(VOICE_DIR, doc["filename"]))
        except:
            pass
        await db.voice_notes.delete_one({"_id": ObjectId(note_id)})
    return {"ok": True}
