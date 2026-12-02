from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.models.requests import SpeechRequest
from app.services.speech import SpeechError, synthesize

router = APIRouter()


@router.post("/tts")
async def tts(body: SpeechRequest) -> Response:
    try:
        audio = await synthesize(body.text, body.tone)
    except Exception as exc:
        message = str(exc) if isinstance(exc, SpeechError) else f"Couldn't reach Sarvam ({type(exc).__name__})."
        raise HTTPException(502, {"code": "tts_failed", "message": message}) from exc
    return Response(audio, media_type="audio/mpeg")
