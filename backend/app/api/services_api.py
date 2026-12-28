from datetime import datetime, timezone
from typing import Any

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.config import Settings, get_settings
from app.schemas.platform import ChatRequest, ChatResponse
from app.services.messages import get_lang, msg
from app.services.rate_limit import rate_limit_chat

router = APIRouter(prefix="/api", tags=["services"])


@router.get("/weather")
async def get_weather(
    request: Request,
    lat: float = Query(ge=-90.0, le=90.0),
    lon: float = Query(ge=-180.0, le=180.0),
) -> dict[str, Any]:
    lang = get_lang(request)
    """Fetch REAL weather data from Open-Meteo (free for non-commercial use, no API key required)."""
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "current": "temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m",
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
        "timezone": "Asia/Kolkata",
        "forecast_days": 7,
    }
    try:
        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=msg("weather_unreachable", lang),
        ) from exc

    return {
        "source": "Open-Meteo (https://open-meteo.com/)",
        "terms_note": "Free for non-commercial use; check Open-Meteo license before commercial launch.",
        "latitude": lat,
        "longitude": lon,
        "current": data.get("current", {}),
        "daily": data.get("daily", {}),
    }


@router.get("/market/insights")
def get_market_insights(request: Request) -> dict[str, Any]:
    """Honest endpoint: reports no invented Agmarknet prices until approved dataset/API key exists."""
    lang = get_lang(request)
    return {
        "source": "Agmarknet via data.gov.in",
        "data_ready": False,
        "last_updated": None,
        "series": [],
        "message": msg("market_not_ready", lang),
    }


@router.post("/chat", response_model=ChatResponse, dependencies=[Depends(rate_limit_chat)])
async def farming_assistant(
    payload: ChatRequest,
    settings: Settings = Depends(get_settings),
) -> ChatResponse:
    """Multilingual (EN/HI/MR) AI farming assistant. API key stays ONLY on the backend."""
    now = datetime.now(timezone.utc)
    if not settings.ai_api_key.strip():
        fallback = {
            "en": (
                "The AI Assistant API key is not configured on the backend yet (AI_API_KEY in backend/.env). "
                "Once configured, I will answer farming questions in English, Hindi, and Marathi."
            ),
            "hi": (
                "बैकएंड पर AI Assistant API कुंजी अभी कॉन्फ़िगर नहीं है (backend/.env में AI_API_KEY)। "
                "सेटअप के बाद मैं हिंदी, अंग्रेज़ी और मराठी में उत्तर दूँगा।"
            ),
            "mr": (
                "बॅकएंडवर AI Assistant API की अद्याप कॉन्फिगर केलेली नाही (backend/.env मध्ये AI_API_KEY). "
                "सेटअपनंतर मी मराठी, हिंदी आणि इंग्रजीमध्ये उत्तरे देईन."
            ),
        }
        return ChatResponse(
            reply=fallback[payload.language],
            language=payload.language,
            provider_configured=False,
            created_at=now,
        )

    lang_name = {"en": "English", "hi": "Hindi", "mr": "Marathi"}[payload.language]
    system_prompt = (
        f"You are Earnifier 2.0's helpful Indian smart agriculture assistant. Reply strictly in {lang_name}. "
        "Be honest, practical, avoid guaranteeing yields or exact chemical dosages, and suggest a soil test "
        "or local Krishi Vigyan Kendra / agriculture expert when appropriate."
    )

    try:
        async with httpx.AsyncClient(timeout=25.0) as client:
            resp = await client.post(
                f"{settings.ai_api_base_url.rstrip('/')}/chat/completions",
                headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                json={
                    "model": settings.ai_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": payload.message},
                    ],
                    "max_tokens": 900,
                },
            )
            if resp.status_code == 429:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="AI service is busy (rate limit reached). Please wait 10 seconds and try again.",
                )
            resp.raise_for_status()
            data = resp.json()
            reply_text = (data["choices"][0]["message"].get("content") or "").strip()
            if not reply_text:
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail="The AI assistant returned an empty reply. Please try again.",
                )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="AI service is temporarily unavailable. Please try again in a moment.",
        ) from exc

    return ChatResponse(
        reply=reply_text,
        language=payload.language,
        provider_configured=True,
        created_at=now,
    )
