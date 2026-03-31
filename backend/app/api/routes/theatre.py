from fastapi import APIRouter, HTTPException, Depends, BackgroundTasks
from datetime import datetime
from bson import ObjectId
from typing import Optional, List
from pydantic import BaseModel
from app.core.security import get_current_user
from app.core.database import db
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import os

router = APIRouter(prefix="/theatre", tags=["Private Theatre"])

def serialize(doc):
    if doc:
        doc["id"] = str(doc.pop("_id", doc.get("id", "")))
    return doc

# ── SEED THEATRES ─────────────────────────────────────────────
SEED_THEATRES = [
    {
        "name": "StarBox Private Cinema",
        "city": "Bangalore",
        "address": "12, Indiranagar 100 Feet Road, Bangalore - 560038",
        "latitude": 12.9784,
        "longitude": 77.6408,
        "description": "Premium private theatre with 4K projection, Dolby Atmos sound, and luxury recliner seats for 2-8 people.",
        "capacity": 8,
        "price_per_hour": 999,
        "images": [],
        "amenities": ["4K Projector", "Dolby Atmos", "AC", "Recliner Seats", "Couple Seat", "Bluetooth Speaker"],
        "snacks": [
            {"name": "Popcorn (Salted)", "price": 150, "emoji": "🍿"},
            {"name": "Popcorn (Caramel)", "price": 180, "emoji": "🍿"},
            {"name": "Nachos with Dip", "price": 200, "emoji": "🧀"},
            {"name": "Cold Coffee (2)", "price": 250, "emoji": "☕"},
            {"name": "Cake Slice", "price": 180, "emoji": "🎂"},
            {"name": "Chocolate Platter", "price": 350, "emoji": "🍫"},
            {"name": "Couple Combo (Popcorn+Drinks)", "price": 399, "emoji": "🥤"},
        ],
        "slots": ["10:00 AM", "12:30 PM", "3:00 PM", "5:30 PM", "8:00 PM", "10:30 PM"],
        "contact_phone": "+91-9876543210",
        "contact_email": "bookings@starbox.in",
        "contact_whatsapp": "+91-9876543210",
        "rating": 4.8,
        "active": True,
    },
    {
        "name": "Cine Nest",
        "city": "Bangalore",
        "address": "45, Koramangala 5th Block, Bangalore - 560095",
        "latitude": 12.9352,
        "longitude": 77.6245,
        "description": "Cozy private screening room with bean bags and floor cushions. Perfect for an intimate movie night.",
        "capacity": 6,
        "price_per_hour": 799,
        "images": [],
        "amenities": ["Full HD Projector", "Surround Sound", "AC", "Bean Bags", "Floor Cushions", "Fairy Lights"],
        "snacks": [
            {"name": "Popcorn Bucket", "price": 199, "emoji": "🍿"},
            {"name": "Sandwich Platter", "price": 299, "emoji": "🥪"},
            {"name": "Milkshake (2)", "price": 280, "emoji": "🥤"},
            {"name": "Pizza (6 inch)", "price": 349, "emoji": "🍕"},
            {"name": "Brownie + Ice cream", "price": 250, "emoji": "🍨"},
            {"name": "Couple Special (All in)", "price": 599, "emoji": "💕"},
        ],
        "slots": ["11:00 AM", "2:00 PM", "5:00 PM", "8:00 PM", "11:00 PM"],
        "contact_phone": "+91-9876543211",
        "contact_email": "hello@cinenest.in",
        "contact_whatsapp": "+91-9876543211",
        "rating": 4.6,
        "active": True,
    },
    {
        "name": "The Screening Room",
        "city": "Delhi",
        "address": "22, Hauz Khas Village, New Delhi - 110016",
        "latitude": 28.5535,
        "longitude": 77.2025,
        "description": "Upscale private theatre with vintage decor and state-of-the-art projection.",
        "capacity": 10,
        "price_per_hour": 1499,
        "images": [],
        "amenities": ["4K Laser Projector", "Dolby Atmos", "AC", "Sofa Seating", "Private Bar", "Decoration Service"],
        "snacks": [
            {"name": "Popcorn (Large)", "price": 200, "emoji": "🍿"},
            {"name": "Mocktails (2)", "price": 350, "emoji": "🍹"},
            {"name": "Cheese Fries", "price": 250, "emoji": "🍟"},
            {"name": "Pasta Bowl", "price": 399, "emoji": "🍝"},
            {"name": "Birthday Cake (1kg)", "price": 899, "emoji": "🎂"},
            {"name": "Premium Couple Package", "price": 999, "emoji": "💕"},
        ],
        "slots": ["10:00 AM", "1:00 PM", "4:00 PM", "7:00 PM", "10:00 PM"],
        "contact_phone": "+91-9876543212",
        "contact_email": "book@screeningroom.in",
        "contact_whatsapp": "+91-9876543212",
        "rating": 4.9,
        "active": True,
    },
]

async def ensure_theatres_seeded():
    count = await db.theatres.count_documents({})
    if count == 0:
        docs = [{"_id": str(ObjectId()), "created_at": datetime.utcnow(), **t} for t in SEED_THEATRES]
        await db.theatres.insert_many(docs)

# ── MODELS ────────────────────────────────────────────────────
class BookingCreate(BaseModel):
    theatre_id: str
    date: str          # "2026-03-20"
    slot: str          # "8:00 PM"
    movie_name: str    # user ki apni movie
    snack_ids: List[str] = []
    guests: int = 2
    special_requests: Optional[str] = ""
    decoration: Optional[bool] = False

# ── SEND NOTIFICATION ─────────────────────────────────────────
async def send_booking_notification(booking: dict, theatre: dict):
    """Theatre owner ko email + notification bhejo"""
    try:
        # Email via SMTP (Gmail)
        smtp_user = os.getenv("SMTP_USER", "")
        smtp_pass = os.getenv("SMTP_PASS", "")
        
        if not smtp_user or not smtp_pass:
            print("SMTP not configured, skipping email")
            return

        snacks_text = ""
        if booking.get("snacks"):
            snacks_text = "\n".join([f"  - {s['name']} x1 (₹{s['price']})" for s in booking["snacks"]])

        body = f"""
🎬 NEW BOOKING - {theatre['name']}

Booking ID: {booking['booking_id']}
Date: {booking['date']}
Time Slot: {booking['slot']}
Movie: {booking['movie_name']}
Guests: {booking['guests']}
Customer: {booking['user_name']}
Contact: {booking['user_email']}

Snacks Ordered:
{snacks_text if snacks_text else '  None'}

Special Requests: {booking.get('special_requests', 'None')}
Decoration: {'Yes' if booking.get('decoration') else 'No'}

Total Amount: ₹{booking['total_amount']}

Please confirm this booking by contacting the customer.
        """

        msg = MIMEMultipart()
        msg['From'] = smtp_user
        msg['To'] = theatre['contact_email']
        msg['Subject'] = f"🎬 New Booking - {booking['date']} {booking['slot']}"
        msg.attach(MIMEText(body, 'plain'))

        with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
            server.login(smtp_user, smtp_pass)
            server.send_message(msg)
            
        print(f"Email sent to {theatre['contact_email']}")
    except Exception as e:
        print(f"Email error: {e}")

# ── ROUTES ────────────────────────────────────────────────────
@router.get("/")
async def get_theatres(
    city: Optional[str] = None,
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    cu=Depends(get_current_user)
):
    await ensure_theatres_seeded()
    query = {"active": True}
    if city:
        query["city"] = {"$regex": city, "$options": "i"}
    
    docs = await db.theatres.find(query).to_list(50)
    result = []
    for t in docs:
        t["id"] = t.pop("_id", t.get("id"))
        result.append(t)
    return result

@router.get("/{theatre_id}")
async def get_theatre(theatre_id: str, cu=Depends(get_current_user)):
    await ensure_theatres_seeded()
    doc = await db.theatres.find_one({"_id": theatre_id})
    if not doc:
        raise HTTPException(404, "Theatre not found.")
    doc["id"] = doc.pop("_id")
    return doc

@router.get("/{theatre_id}/availability")
async def get_availability(theatre_id: str, date: str, cu=Depends(get_current_user)):
    """Check which slots are already booked for a date"""
    booked = await db.theatre_bookings.find({
        "theatre_id": theatre_id,
        "date": date,
        "status": {"$in": ["confirmed", "pending"]}
    }).to_list(50)
    booked_slots = [b["slot"] for b in booked]
    return {"booked_slots": booked_slots, "date": date}

@router.post("/book")
async def book_theatre(
    data: BookingCreate,
    background_tasks: BackgroundTasks,
    cu=Depends(get_current_user)
):
    theatre = await db.theatres.find_one({"_id": data.theatre_id})
    if not theatre:
        raise HTTPException(404, "Theatre not found.")

    # Check if slot already booked
    existing = await db.theatre_bookings.find_one({
        "theatre_id": data.theatre_id,
        "date": data.date,
        "slot": data.slot,
        "status": {"$in": ["confirmed", "pending"]}
    })
    if existing:
        raise HTTPException(400, "This slot is already booked. Please choose another.")

    # Calculate total
    base_price = theatre["price_per_hour"] * 2  # minimum 2 hours
    
    snack_details = []
    snack_total = 0
    for snack in theatre.get("snacks", []):
        if snack["name"] in data.snack_ids:
            snack_details.append(snack)
            snack_total += snack["price"]
    
    decoration_price = 500 if data.decoration else 0
    total = base_price + snack_total + decoration_price

    booking_id = str(ObjectId())[:8].upper()

    booking = {
        "_id": str(ObjectId()),
        "booking_id": booking_id,
        "theatre_id": data.theatre_id,
        "theatre_name": theatre["name"],
        "theatre_address": theatre["address"],
        "user_id": cu["_id"],
        "user_name": cu["name"],
        "user_email": cu.get("email", ""),
        "couple_space_id": cu.get("couple_space_id", ""),
        "date": data.date,
        "slot": data.slot,
        "movie_name": data.movie_name,
        "snacks": snack_details,
        "guests": data.guests,
        "special_requests": data.special_requests,
        "decoration": data.decoration,
        "base_price": base_price,
        "snack_total": snack_total,
        "decoration_price": decoration_price,
        "total_amount": total,
        "status": "pending",
        "created_at": datetime.utcnow(),
    }

    await db.theatre_bookings.insert_one(booking)

    # Send notification to theatre in background
    background_tasks.add_task(send_booking_notification, booking, theatre)

    return {
        "booking_id": booking_id,
        "status": "pending",
        "message": "Booking request sent! Theatre will confirm shortly.",
        "total_amount": total,
        "theatre_name": theatre["name"],
        "date": data.date,
        "slot": data.slot,
        "movie_name": data.movie_name,
        "contact_phone": theatre["contact_phone"],
        "contact_whatsapp": theatre["contact_whatsapp"],
    }

@router.get("/bookings/my")
async def my_bookings(cu=Depends(get_current_user)):
    docs = await db.theatre_bookings.find(
        {"user_id": cu["_id"]}
    ).sort("created_at", -1).to_list(20)
    for d in docs:
        d["id"] = str(d.pop("_id"))
    return docs

@router.put("/bookings/{booking_id}/cancel")
async def cancel_booking(booking_id: str, cu=Depends(get_current_user)):
    result = await db.theatre_bookings.update_one(
        {"_id": booking_id, "user_id": cu["_id"]},
        {"$set": {"status": "cancelled", "cancelled_at": datetime.utcnow()}}
    )
    if result.matched_count == 0:
        raise HTTPException(404, "Booking not found.")
    return {"ok": True}

# ── ADMIN: Add Theatre ────────────────────────────────────────
@router.post("/admin/add")
async def add_theatre(data: dict, cu=Depends(get_current_user)):
    """Admin manually add a private theatre"""
    doc = {
        "_id": str(ObjectId()),
        "active": True,
        "created_at": datetime.utcnow(),
        **data
    }
    await db.theatres.insert_one(doc)
    doc["id"] = doc.pop("_id")
    return doc
