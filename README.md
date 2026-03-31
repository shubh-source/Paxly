# Relationship OS v2 — Full Stack MVP

> Python + FastAPI backend · React web · React Native mobile · WebRTC calls · No Firebase

---

## 🗂️ Project Structure

```
ros2/
├── backend/                  ← Python FastAPI + MongoDB
│   ├── app/
│   │   ├── main.py           ← Entry point
│   │   ├── core/             config, database, security (JWT)
│   │   ├── models/           Pydantic schemas
│   │   ├── api/routes/       auth, couple, chat, mood, memories, explore, ai
│   │   └── websocket/        Real-time handler + WebRTC signaling
│   ├── requirements.txt
│   └── .env.example
│
├── web/                      ← React + Vite
│   └── src/
│       ├── pages/            All 20 screens
│       ├── services/         api.js, websocket.js
│       └── context/          AuthContext
│
└── mobile/                   ← React Native + Expo
    ├── app/                  Expo Router screens
    └── src/                  Services, context, components
```

---

## ✅ What's Built

| Feature                   | Backend | Web | Mobile |
|---------------------------|---------|-----|--------|
| JWT Auth (register/login) | ✅      | ✅  | ✅     |
| Partner invite codes      | ✅      | ✅  | ✅     |
| Real-time chat (WebSocket)| ✅      | ✅  | ✅     |
| Photo/media sharing       | ✅      | ✅  | ✅     |
| Emoji reactions           | ✅      | ✅  | ✅     |
| Typing indicators         | ✅      | ✅  | ✅     |
| Mood sync                 | ✅      | ✅  | ✅     |
| Mood history              | ✅      | ✅  | ✅     |
| Memory vault              | ✅      | ✅  | ✅     |
| Explore date spots        | ✅      | ✅  | ✅     |
| AI assistant (GPT-4o-mini)| ✅      | ✅  | ✅     |
| Video calls (WebRTC)      | ✅      | ✅  | ✅     |
| Voice calls (WebRTC)      | ✅      | ✅  | ✅     |
| Online presence           | ✅      | ✅  | ✅     |

---

## 🚀 Setup — Step by Step

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB (install from mongodb.com or use MongoDB Atlas free tier)

---

### 1. Backend Setup

```bash
cd backend

# Copy and edit env file
cp .env.example .env
# Edit .env and add:
#   MONGODB_URL=mongodb://localhost:27017
#   SECRET_KEY=any-random-long-string
#   OPENAI_API_KEY=sk-your-key-here

# Create virtual environment
python -m venv venv
source venv/bin/activate      # Mac/Linux
venv\Scripts\activate         # Windows

# Install dependencies
pip install -r requirements.txt

# Run the backend
uvicorn app.main:app --reload --port 8000
```

Backend runs at: **http://localhost:8000**
API docs at:     **http://localhost:8000/docs**

---

### 2. Web App Setup

```bash
cd web
npm install
npm run dev
```

Web app runs at: **http://localhost:3000**

---

### 3. Mobile App Setup

```bash
cd mobile
npm install

# Install Expo Go on your phone from App Store / Play Store
npx expo start
# Scan QR code with Expo Go
```

⚠️ For the mobile app to connect to your backend:
- Edit `mobile/src/services/api.js`
- Change `API_BASE` to your computer's local IP (e.g., `http://192.168.1.5:8000`)
- Same for `WS_BASE` → `ws://192.168.1.5:8000`

---

## 🔑 Only 1 API Key Needed for MVP

Add this to `backend/.env`:
```
OPENAI_API_KEY=sk-your-key-here
```
Everything else (auth, chat, mood, memories) works without any external API.

---

## 📹 Video/Voice Calls (WebRTC)

WebRTC works **without any API cost** because:
- It uses **STUN servers** from Google (free, no signup)
- Signaling happens through your **own WebSocket server**
- The actual video/audio streams go **peer-to-peer** between the two users

For production (if users are on different networks): add a TURN server.
Free options: coturn (self-hosted), Metered.ca (free tier)

---

## 🗄️ MongoDB Setup (Local)

**Option A: Local install**
```bash
# Mac
brew install mongodb-community
brew services start mongodb-community

# Ubuntu
sudo apt install mongodb
sudo systemctl start mongodb
```

**Option B: MongoDB Atlas (Free cloud)**
1. Go to mongodb.com/atlas → Create free cluster
2. Get connection string
3. Put in `.env` as `MONGODB_URL=mongodb+srv://...`

---

## 🌐 Deploy to Production

**Backend:**
```bash
# On any VPS (e.g., DigitalOcean $4/mo)
pip install gunicorn
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

**Web:**
```bash
cd web && npm run build
# Deploy /dist to Vercel, Netlify, or Nginx
```

**Mobile:**
```bash
npm install -g eas-cli
eas build --platform all
```

---

## 📁 Key Files to Know

| File | Purpose |
|------|---------|
| `backend/.env` | All secrets go here |
| `backend/app/main.py` | FastAPI app, routes, CORS |
| `backend/app/websocket/handler.py` | Real-time chat + WebRTC signaling |
| `web/src/services/api.js` | All API calls |
| `web/src/services/websocket.js` | WebSocket + WebRTC helpers |
| `mobile/src/services/api.js` | Mobile API + change URL here |

---

## 💬 API Endpoints Reference

```
POST   /api/auth/register          Register new user
POST   /api/auth/login             Login
GET    /api/auth/me                Get current user

POST   /api/couple/invite/generate Generate invite code
POST   /api/couple/invite/accept   Accept invite (creates couple space)
GET    /api/couple/space           Get space + partner info

GET    /api/chat/messages          Get chat history
POST   /api/chat/upload-media      Upload image/voice
POST   /api/chat/messages/:id/react Add emoji reaction

POST   /api/mood/                  Submit mood
GET    /api/mood/today             Today's moods (both users)
GET    /api/mood/history           Full mood history

GET    /api/memories/              Get all memories
POST   /api/memories/              Create memory (multipart)
DELETE /api/memories/:id           Delete memory

GET    /api/explore/places         Get nearby places
GET    /api/explore/categories     Get categories

POST   /api/ai/chat                AI assistant

WS     /ws?token=JWT               WebSocket (chat + WebRTC)
```
