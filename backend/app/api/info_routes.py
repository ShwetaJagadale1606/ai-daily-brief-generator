from typing import Any

from fastapi import APIRouter, Query

from app.config import get_settings
from app.sources.http_client import get_http
from app.sources.weather import geocode

router = APIRouter()


@router.get("/health")
async def health() -> dict[str, Any]:
    s = get_settings()
    return {"status": "ok", "llm": bool(s.groq_api_key.strip()), "voice": bool(s.sarvam_api_key.strip())}


@router.get("/geocode")
async def geocode_search(q: str = Query(min_length=2, max_length=80)) -> list[dict[str, Any]]:
    places = await geocode(get_http(), q, count=5)
    return [{"label": p.label, "latitude": p.latitude, "longitude": p.longitude, "timezone": p.timezone} for p in places]
