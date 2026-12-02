import base64
import re

from app.config import get_settings
from app.models.requests import Tone
from app.sources.http_client import get_http

SARVAM_URL = "https://api.sarvam.ai/text-to-speech"
VOICE = "priya"
PACE: dict[str, float] = {"professional": 1.0, "casual": 1.05, "witty": 1.05, "executive": 1.1}


class SpeechError(RuntimeError):
    pass


_SPEECH_RULES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"(\d)\s*°\s*C\b"), r"\1 degrees Celsius"),
    (re.compile(r"(\d)\s*°"), r"\1 degrees"),
    (re.compile(r"(\d)\s*km/h\b"), r"\1 kilometres per hour"),
    (re.compile(r"(\d)\s*%"), r"\1 percent"),
    (re.compile(r"\b1:1\b"), "one-on-one"),
    (re.compile(r"(\d)\s*[–-]\s*(\d)"), r"\1 to \2"),
    (re.compile(r"\s*[—–]\s*"), ", "),
    (re.compile(r"\s&\s"), " and "),
    (re.compile(r"\bAQI\b"), "air quality index"),
    (re.compile(r"\bUV\b"), "U V"),
    (re.compile(r"\s+([,.!?])"), r"\1"),
]


def speakable(text: str) -> str:
    out = " ".join(text.split())
    for pattern, repl in _SPEECH_RULES:
        out = pattern.sub(repl, out)
    return out.strip()


async def synthesize(text: str, tone: Tone) -> bytes:
    key = get_settings().sarvam_api_key.strip()
    if not key:
        raise SpeechError("Add SARVAM_API_KEY to backend/.env to hear the brief.")
    resp = await get_http().post(
        SARVAM_URL,
        headers={"api-subscription-key": key},
        json={
            "text": speakable(text),
            "language_code": "en-IN",
            "model": "bulbul:v3",
            "speaker": VOICE,
            "pace": PACE[tone],
            "output_audio_codec": "mp3",
        },
        timeout=60,
    )
    if resp.status_code >= 400:
        raise SpeechError(f"Sarvam couldn't read this out ({resp.status_code}).")
    return base64.b64decode(resp.json()["audios"][0])
