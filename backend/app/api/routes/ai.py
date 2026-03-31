from fastapi import APIRouter, HTTPException, Depends
from groq import AsyncGroq
from app.models.schemas import AIRequest, AIResponse
from app.core.security import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/ai", tags=["AI"])

SYSTEM_PROMPT = """You are a compassionate relationship assistant built into Relationship OS — a private app for couples.

Your role:
- Help couples communicate better and understand each other
- Provide warm, practical relationship advice
- Suggest date ideas, conversation starters, and ways to show appreciation
- Be non-judgmental and supportive

Rules:
- Keep responses concise (2-4 sentences unless more detail is requested)
- Never access or reference private chat messages
- For serious issues (abuse, mental health crises), always recommend professional help
- Stay warm, calm, and positive in tone
- You are NOT a therapist — always clarify this for serious issues"""

@router.post("/chat", response_model=AIResponse)
async def ai_chat(data: AIRequest, cu=Depends(get_current_user)):
    if not settings.GROQ_API_KEY:
        raise HTTPException(503, "AI service not configured. Add GROQ_API_KEY to .env")

    if len(data.messages) > 20:
        data.messages = data.messages[-20:]

    client = AsyncGroq(api_key=settings.GROQ_API_KEY)
    try:
        response = await client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                *[{"role": m.role, "content": m.content} for m in data.messages]
            ],
            temperature=0.7,
            max_tokens=400,
        )
        reply = response.choices[0].message.content
        return AIResponse(reply=reply)
    except Exception as e:
        raise HTTPException(500, f"AI service error: {str(e)}")