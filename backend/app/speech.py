import base64
import re

from app.config import settings
from app.models import Tone
from app.sources import http

SARVAM_URL = "https://api.sarvam.ai/text-to-speech"
PACE = {"professional": 1.0, "casual": 1.05, "witty": 1.05, "executive": 1.1}
SPOKEN = [
    (r"(\d)\s*°\s*C\b", r"\1 degrees Celsius"),
    (r"(\d)\s*°", r"\1 degrees"),
    (r"(\d)\s*km/h\b", r"\1 kilometres per hour"),
    (r"(\d)\s*%", r"\1 percent"),
    (r"(\d)\s*[–-]\s*(\d)", r"\1 to \2"),
    (r"\s*[—–]\s*", ", "),
    (r"\s&\s", " and "),
    (r"\bAQI\b", "air quality index"),
    (r"\bUV\b", "U V"),
]


def speakable(text: str) -> str:
    text = " ".join(text.split())
    for pattern, spoken in SPOKEN:
        text = re.sub(pattern, spoken, text)
    return text


async def synthesize(text: str, tone: Tone) -> bytes:
    resp = await http.post(
        SARVAM_URL,
        headers={"api-subscription-key": settings.sarvam_api_key},
        json={"text": speakable(text), "language_code": "en-IN", "model": "bulbul:v3", "speaker": "priya", "pace": PACE[tone], "output_audio_codec": "mp3"},
        timeout=60,
    )
    resp.raise_for_status()
    return base64.b64decode(resp.json()["audios"][0])
