from fastapi import APIRouter, HTTPException, status
from datetime import datetime
from bson import ObjectId
from app.models.schemas import UserCreate, UserLogin, Token, UserOut
from app.core.security import hash_password, verify_password, create_access_token
from app.core.database import db

router = APIRouter(prefix="/auth", tags=["auth"])

def user_to_out(u: dict) -> UserOut:
    return UserOut(
        id=str(u["_id"]),
        name=u["name"],
        email=u["email"],
        couple_space_id=u.get("couple_space_id"),
        partner_id=u.get("partner_id"),
        is_premium=u.get("is_premium", False),
        created_at=u.get("created_at", datetime.utcnow()),
    )

@router.post("/register", response_model=Token, status_code=201)
async def register(data: UserCreate):
    # Check email exists
    if await db.users.find_one({"email": data.email.lower()}):
        raise HTTPException(status_code=400, detail="Email already registered.")

    user_id = str(ObjectId())
    user_doc = {
        "_id": user_id,
        "name": data.name.strip(),
        "email": data.email.lower(),
        "password": hash_password(data.password),
        "couple_space_id": None,
        "partner_id": None,
        "is_premium": False,
        "created_at": datetime.utcnow(),
    }
    await db.users.insert_one(user_doc)

    token = create_access_token({"sub": user_id})
    return Token(access_token=token, user=user_to_out(user_doc))

@router.post("/login", response_model=Token)
async def login(data: UserLogin):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid email or password.")

    token = create_access_token({"sub": user["_id"]})
    return Token(access_token=token, user=user_to_out(user))

@router.get("/me", response_model=UserOut)
async def get_me(current_user: dict = __import__('fastapi').Depends(__import__('app.core.security', fromlist=['get_current_user']).get_current_user)):
    return user_to_out(current_user)
