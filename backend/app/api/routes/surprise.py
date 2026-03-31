from fastapi import APIRouter, HTTPException, Depends, UploadFile, File, Form
from fastapi.responses import HTMLResponse, FileResponse
from datetime import datetime
from bson import ObjectId
from typing import Optional, List
from pydantic import BaseModel
from app.core.security import get_current_user
from app.core.database import db
import os, shutil, httpx, json

router = APIRouter(prefix="/surprise", tags=["Surprise Pages"])

SURPRISE_DIR = "./media/surprises"
os.makedirs(SURPRISE_DIR, exist_ok=True)

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")

# ── MODELS ────────────────────────────────────────────────────
class SurpriseCreate(BaseModel):
    occasion: str        # birthday, anniversary, sorry, love, celebration, custom
    recipient_name: str
    sender_name: str
    message: str
    song_url: Optional[str] = ""      # YouTube embed URL
    color_theme: Optional[str] = "romantic"  # romantic, cute, elegant, fun, minimal
    photos: Optional[List[str]] = []  # already uploaded photo URLs

# ── AI HTML GENERATOR ─────────────────────────────────────────
async def generate_surprise_page(data: SurpriseCreate, page_id: str) -> str:
    """Claude API se beautiful HTML page generate karo"""

    occasion_prompts = {
        "birthday": "a magical birthday celebration page with confetti, balloons, and warm birthday vibes",
        "anniversary": "a romantic anniversary page with elegant design, roses, and love memories",
        "sorry": "a heartfelt apology page with soft colors, gentle animations, and sincere sorry message",
        "love": "a romantic love confession page with hearts, soft animations, and deep feelings",
        "celebration": "a joyful celebration page with vibrant colors and party vibes",
        "custom": "a beautiful personalized page",
    }

    color_themes = {
        "romantic": {"bg": "#1a0a0a", "accent": "#e85d8a", "text": "#fff0f5", "secondary": "#2d1219"},
        "cute": {"bg": "#0d1a2d", "accent": "#ff9ecd", "text": "#fff0f8", "secondary": "#1a2d40"},
        "elegant": {"bg": "#0d0d0f", "accent": "#C9A96E", "text": "#F0EDE8", "secondary": "#161618"},
        "fun": {"bg": "#0d1a0d", "accent": "#6ee89a", "text": "#f0fff4", "secondary": "#122112"},
        "minimal": {"bg": "#0f0f0f", "accent": "#ffffff", "text": "#e0e0e0", "secondary": "#1a1a1a"},
    }

    theme = color_themes.get(data.color_theme, color_themes["romantic"])
    occasion_desc = occasion_prompts.get(data.occasion, occasion_prompts["custom"])

    photos_html = ""
    if data.photos:
        photos_html = "\n".join([f'<img src="{p}" alt="memory" class="memory-photo">' for p in data.photos[:6]])

    song_html = ""
    if data.song_url:
        # Convert YouTube URL to embed
        yt_id = ""
        if "youtube.com/watch?v=" in data.song_url:
            yt_id = data.song_url.split("v=")[1].split("&")[0]
        elif "youtu.be/" in data.song_url:
            yt_id = data.song_url.split("youtu.be/")[1].split("?")[0]
        if yt_id:
            song_html = f'<iframe src="https://www.youtube.com/embed/{yt_id}?autoplay=1&loop=1" style="display:none" allow="autoplay"></iframe>'

    prompt = f"""Create a stunning, emotional single-page HTML website for {occasion_desc}.

Details:
- For: {data.recipient_name}
- From: {data.sender_name}  
- Message: {data.message}
- Color theme: bg={theme['bg']}, accent={theme['accent']}, text={theme['text']}

Requirements:
- Single HTML file with all CSS and JS inline
- Beautiful animations (floating hearts, particles, fade-ins)
- Emotional and personal feel
- Mobile responsive
- Include this in <body>: {song_html if song_html else '<!-- no song -->'}
- Photo gallery section if photos exist: {photos_html if photos_html else '<!-- no photos -->'}
- Large, beautiful typography
- Smooth scroll animations
- A special reveal button that shows the main message with animation
- Footer with "Made with ❤️ on Paxly"

Return ONLY the complete HTML code, nothing else. Start with <!DOCTYPE html>"""

    try:
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": ANTHROPIC_API_KEY,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json"
                },
                json={
                    "model": "claude-opus-4-5",
                    "max_tokens": 8000,
                    "messages": [{"role": "user", "content": prompt}]
                }
            )
            result = resp.json()
            html = result["content"][0]["text"]
            # Clean up if Claude added markdown
            if html.startswith("```"):
                html = html.split("```html\n", 1)[-1].rsplit("```", 1)[0]
            return html
    except Exception as e:
        print(f"AI generation error: {e}")
        # Fallback beautiful template
        return generate_fallback_html(data, theme, photos_html, song_html)

def generate_fallback_html(data, theme, photos_html, song_html):
    """Agar AI fail ho toh ye beautiful fallback use karo"""
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>For {data.recipient_name} 💕</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500&family=DM+Sans:wght@300;400&display=swap');
  * {{ margin: 0; padding: 0; box-sizing: border-box; }}
  body {{ background: {theme['bg']}; color: {theme['text']}; font-family: 'DM Sans', sans-serif; min-height: 100vh; overflow-x: hidden; }}
  .hero {{ min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 24px; text-align: center; position: relative; }}
  .hearts {{ position: fixed; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 0; }}
  .heart {{ position: absolute; font-size: 1.5rem; animation: float 6s infinite; opacity: 0.3; }}
  @keyframes float {{ 0% {{ transform: translateY(100vh) rotate(0deg); opacity: 0; }} 50% {{ opacity: 0.4; }} 100% {{ transform: translateY(-100px) rotate(360deg); opacity: 0; }} }}
  h1 {{ font-family: 'Cormorant Garamond', serif; font-size: clamp(2.5rem, 8vw, 5rem); font-weight: 300; color: {theme['accent']}; margin-bottom: 16px; animation: fadeIn 2s ease; }}
  .subtitle {{ font-size: 1.1rem; opacity: 0.7; margin-bottom: 48px; animation: fadeIn 2.5s ease; }}
  .message-btn {{ background: {theme['accent']}; color: {theme['bg']}; border: none; padding: 16px 40px; border-radius: 99px; font-size: 1rem; cursor: pointer; font-family: 'DM Sans', sans-serif; font-weight: 500; transition: transform 0.3s; animation: fadeIn 3s ease; }}
  .message-btn:hover {{ transform: scale(1.05); }}
  .message-section {{ display: none; padding: 40px 24px; max-width: 600px; margin: 0 auto; animation: fadeIn 1s ease; }}
  .message-section.show {{ display: block; }}
  .message-card {{ background: {theme['secondary']}; border: 1px solid {theme['accent']}33; border-radius: 20px; padding: 40px; margin-bottom: 24px; }}
  .message-text {{ font-size: 1.15rem; line-height: 1.9; color: {theme['text']}; white-space: pre-wrap; }}
  .from {{ color: {theme['accent']}; margin-top: 24px; font-size: 0.9rem; }}
  .photos {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; padding: 24px; max-width: 800px; margin: 0 auto; }}
  .memory-photo {{ width: 100%; border-radius: 12px; object-fit: cover; aspect-ratio: 1; }}
  .footer {{ text-align: center; padding: 40px; opacity: 0.4; font-size: 0.8rem; }}
  @keyframes fadeIn {{ from {{ opacity: 0; transform: translateY(20px); }} to {{ opacity: 1; transform: translateY(0); }} }}
</style>
</head>
<body>
{song_html}
<div class="hearts" id="hearts"></div>
<div class="hero">
  <h1>For {data.recipient_name}</h1>
  <p class="subtitle">Someone made this just for you 💕</p>
  <button class="message-btn" onclick="reveal()">Open Your Surprise ✨</button>
</div>
<div class="message-section" id="msg">
  <div class="message-card">
    <p class="message-text">{data.message}</p>
    <p class="from">— with love, {data.sender_name} 💕</p>
  </div>
  {f'<div class="photos">{photos_html}</div>' if photos_html else ''}
</div>
<div class="footer">Made with ❤️ on Paxly</div>
<script>
  function reveal() {{
    document.querySelector('.hero').style.display = 'none';
    document.getElementById('msg').classList.add('show');
    window.scrollTo(0, 0);
  }}
  // Floating hearts
  const container = document.getElementById('hearts');
  const emojis = ['❤️','💕','💗','✨','🌹','💫'];
  for(let i = 0; i < 15; i++) {{
    const h = document.createElement('div');
    h.className = 'heart';
    h.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    h.style.left = Math.random() * 100 + '%';
    h.style.animationDelay = Math.random() * 6 + 's';
    h.style.animationDuration = (4 + Math.random() * 4) + 's';
    container.appendChild(h);
  }}
</script>
</body>
</html>"""

# ── ROUTES ────────────────────────────────────────────────────
@router.post("/create")
async def create_surprise(data: SurpriseCreate, cu=Depends(get_current_user)):
    page_id = str(ObjectId())[:12]
    
    # Generate HTML
    html = await generate_surprise_page(data, page_id)
    
    # Save to disk
    page_dir = os.path.join(SURPRISE_DIR, page_id)
    os.makedirs(page_dir, exist_ok=True)
    with open(os.path.join(page_dir, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)
    
    # Save metadata to DB
    doc = {
        "_id": page_id,
        "user_id": cu["_id"],
        "user_name": cu["name"],
        "couple_space_id": cu.get("couple_space_id", ""),
        "occasion": data.occasion,
        "recipient_name": data.recipient_name,
        "sender_name": data.sender_name,
        "color_theme": data.color_theme,
        "photos": data.photos,
        "created_at": datetime.utcnow(),
        "views": 0,
    }
    await db.surprise_pages.insert_one(doc)
    
    return {
        "page_id": page_id,
        "url": f"/surprise/view/{page_id}",
        "full_url": f"http://localhost:8000/surprise/view/{page_id}",  # production mein paxly.app
        "message": "Surprise page created! Share the link with your partner 💕"
    }

@router.get("/view/{page_id}", response_class=HTMLResponse)
async def view_surprise(page_id: str):
    """Public route — no auth needed, partner directly open kar sake"""
    page_path = os.path.join(SURPRISE_DIR, page_id, "index.html")
    if not os.path.exists(page_path):
        raise HTTPException(404, "Surprise page not found or expired.")
    
    # Increment view count
    await db.surprise_pages.update_one({"_id": page_id}, {"$inc": {"views": 1}})
    
    with open(page_path, "r", encoding="utf-8") as f:
        return f.read()

@router.get("/my")
async def my_surprises(cu=Depends(get_current_user)):
    docs = await db.surprise_pages.find(
        {"user_id": cu["_id"]}
    ).sort("created_at", -1).to_list(20)
    for d in docs:
        d["id"] = d.pop("_id")
    return docs

@router.delete("/{page_id}")
async def delete_surprise(page_id: str, cu=Depends(get_current_user)):
    doc = await db.surprise_pages.find_one({"_id": page_id, "user_id": cu["_id"]})
    if not doc:
        raise HTTPException(404, "Not found.")
    
    page_dir = os.path.join(SURPRISE_DIR, page_id)
    if os.path.exists(page_dir):
        shutil.rmtree(page_dir)
    
    await db.surprise_pages.delete_one({"_id": page_id})
    return {"ok": True}

@router.post("/upload-photo")
async def upload_photo(file: UploadFile = File(...), cu=Depends(get_current_user)):
    """Photo upload for surprise page"""
    ext = file.filename.split(".")[-1].lower()
    if ext not in ["jpg", "jpeg", "png", "webp", "gif"]:
        raise HTTPException(400, "Invalid file type.")
    
    filename = f"{ObjectId()}.{ext}"
    path = f"./media/surprises/photos/{filename}"
    os.makedirs("./media/surprises/photos", exist_ok=True)
    
    with open(path, "wb") as f:
        content = await file.read()
        f.write(content)
    
    return {"url": f"/media/surprises/photos/{filename}"}
