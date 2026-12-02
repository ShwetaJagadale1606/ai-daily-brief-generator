import base64

from app.config import get_settings
from app.services import speech


class FakeResponse:
    status_code = 200

    def json(self):
        return {"audios": [base64.b64encode(b"mp3-bytes").decode()]}


class FakeClient:
    sent: dict = {}

    async def post(self, url, headers, json, timeout):
        FakeClient.sent = {"url": url, **json}
        return FakeResponse()


async def test_sarvam_reads_the_brief_in_indian_english(monkeypatch):
    monkeypatch.setattr(get_settings(), "sarvam_api_key", "test-key")
    monkeypatch.setattr(speech, "get_http", lambda: FakeClient())

    audio = await speech.synthesize("High of 31°C, 40% chance of rain.", "executive")

    assert audio == b"mp3-bytes"
    sent = FakeClient.sent
    assert sent["language_code"] == "en-IN" and sent["model"] == "bulbul:v3" and sent["speaker"] == "priya"
    assert sent["pace"] == 1.1 and sent["text"] == "High of 31 degrees Celsius, 40 percent chance of rain."


def test_speakable_rewrites_symbols():
    assert speech.speakable("1:1 at 15:00 — wind 20 km/h, 10–12°C & UV 8") == (
        "one-on-one at 15:00, wind 20 kilometres per hour, 10 to 12 degrees Celsius and U V 8"
    )
