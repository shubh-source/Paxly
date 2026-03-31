from fastapi import APIRouter, HTTPException, Depends, UploadFile, File
from datetime import datetime
from bson import ObjectId
import stripe, os, shutil, uuid
from app.core.security import get_current_user
from app.core.database import db
from app.core.config import settings
from pydantic import BaseModel
from typing import Optional, List

router = APIRouter(prefix="/shop", tags=["Shop"])

def get_stripe():
    stripe.api_key = settings.STRIPE_SECRET_KEY
    return stripe

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id"))
    return doc

# ── Product Models ─────────────────────────
class ProductCreate(BaseModel):
    name: str
    description: str
    price: float  # in INR/USD
    category: str  # flowers, chocolates, clothes, accessories, gifts
    emoji: Optional[str] = "🎁"
    stock: Optional[int] = 100
    images: Optional[List[str]] = []

class OrderCreate(BaseModel):
    product_id: str
    quantity: int = 1
    delivery_address: str
    gift_message: Optional[str] = ""
    is_surprise: Optional[bool] = False

# ── Products ───────────────────────────────
@router.get("/products")
async def get_products(category: Optional[str] = None, cu=Depends(get_current_user)):
    query = {"active": True}
    if category:
        query["category"] = category
    docs = await db.products.find(query).sort("created_at", -1).to_list(100)
    return [serialize(d) for d in docs]

@router.get("/products/{product_id}")
async def get_product(product_id: str, cu=Depends(get_current_user)):
    doc = await db.products.find_one({"_id": ObjectId(product_id)})
    if not doc:
        raise HTTPException(404, "Product not found.")
    return serialize(doc)

# ── Admin: Add Product ─────────────────────
@router.post("/admin/products")
async def add_product(data: ProductCreate, cu=Depends(get_current_user)):
    doc = {
        **data.dict(),
        "active": True,
        "created_at": datetime.utcnow(),
        "created_by": cu["_id"],
    }
    result = await db.products.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    return doc

@router.put("/admin/products/{product_id}")
async def update_product(product_id: str, data: dict, cu=Depends(get_current_user)):
    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": data})
    return {"ok": True}

@router.delete("/admin/products/{product_id}")
async def delete_product(product_id: str, cu=Depends(get_current_user)):
    await db.products.update_one({"_id": ObjectId(product_id)}, {"$set": {"active": False}})
    return {"ok": True}

# ── Stripe Payment ─────────────────────────
@router.post("/create-payment-intent")
async def create_payment_intent(data: OrderCreate, cu=Depends(get_current_user)):
    if not settings.STRIPE_SECRET_KEY:
        raise HTTPException(503, "Payment not configured.")
    product = await db.products.find_one({"_id": ObjectId(data.product_id)})
    if not product:
        raise HTTPException(404, "Product not found.")
    
    s = get_stripe()
    amount = int(product["price"] * data.quantity * 100)  # cents/paise
    
    intent = s.PaymentIntent.create(
        amount=amount,
        currency="inr",
        metadata={
            "product_id": data.product_id,
            "buyer_id": cu["_id"],
            "couple_space_id": cu.get("couple_space_id", ""),
            "is_surprise": str(data.is_surprise),
        }
    )
    
    # Save pending order
    order = {
        "couple_space_id": cu.get("couple_space_id"),
        "buyer_id": cu["_id"],
        "buyer_name": cu["name"],
        "product_id": data.product_id,
        "product_name": product["name"],
        "product_emoji": product.get("emoji", "🎁"),
        "quantity": data.quantity,
        "amount": product["price"] * data.quantity,
        "delivery_address": data.delivery_address,
        "gift_message": data.gift_message,
        "is_surprise": data.is_surprise,
        "status": "pending",
        "payment_intent_id": intent.id,
        "created_at": datetime.utcnow(),
    }
    await db.orders.insert_one(order)
    
    return {"client_secret": intent.client_secret, "amount": amount}

@router.post("/confirm-order/{payment_intent_id}")
async def confirm_order(payment_intent_id: str, cu=Depends(get_current_user)):
    s = get_stripe()
    intent = s.PaymentIntent.retrieve(payment_intent_id)
    if intent.status == "succeeded":
        await db.orders.update_one(
            {"payment_intent_id": payment_intent_id},
            {"$set": {"status": "confirmed", "confirmed_at": datetime.utcnow()}}
        )
        return {"ok": True, "status": "confirmed"}
    raise HTTPException(400, "Payment not completed.")

@router.get("/orders")
async def get_orders(cu=Depends(get_current_user)):
    docs = await db.orders.find(
        {"buyer_id": cu["_id"]}
    ).sort("created_at", -1).to_list(50)
    return [serialize(d) for d in docs]

# ── Wishlist ───────────────────────────────
@router.post("/wishlist/{product_id}")
async def add_to_wishlist(product_id: str, cu=Depends(get_current_user)):
    await db.wishlists.update_one(
        {"user_id": cu["_id"], "product_id": product_id},
        {"$set": {"user_id": cu["_id"], "product_id": product_id, "added_at": datetime.utcnow()}},
        upsert=True
    )
    return {"ok": True}

@router.delete("/wishlist/{product_id}")
async def remove_wishlist(product_id: str, cu=Depends(get_current_user)):
    await db.wishlists.delete_one({"user_id": cu["_id"], "product_id": product_id})
    return {"ok": True}

@router.get("/wishlist")
async def get_wishlist(cu=Depends(get_current_user)):
    items = await db.wishlists.find({"user_id": cu["_id"]}).to_list(50)
    product_ids = [ObjectId(i["product_id"]) for i in items]
    if not product_ids:
        return []
    products = await db.products.find({"_id": {"$in": product_ids}}).to_list(50)
    return [serialize(p) for p in products]
