import json
import os
from datetime import date

import httpx
import pytest
from fastapi.testclient import TestClient
from langchain_core.language_models.fake_chat_models import GenericFakeChatModel
from langchain_core.messages import AIMessage
from langchain_core.outputs import ChatGeneration, ChatResult

os.environ.setdefault("GROQ_API_KEY", "test-key")

from app import llm

SCRIPT: list[AIMessage] = []
SEEN: list[list] = []


class ScriptedModel(GenericFakeChatModel):
    def bind_tools(self, tools, **kwargs):
        return self

    def _generate(self, messages, *args, **kwargs):
        SEEN.append(messages)
        return ChatResult(generations=[ChatGeneration(message=SCRIPT.pop(0))])


llm.writer_model = llm.chat_model = ScriptedModel(messages=iter([]))

from app import sources
from app.main import app
from app.models import Holiday, Hour, NewsItem, Weather
from app.speech import speakable

PROFILE = {"name": "Shweta", "location": "Pune, Maharashtra, IN", "interests": ["Markets"]}
WEATHER = Weather(
    location="Pune, Maharashtra, IN", temp=25, feels_like=26, high=30, low=17, condition="Clear sky", code=0, wind=6,
    rain_chance=0, uv_max=6, aqi=81, sunrise="06:55", sunset="17:59", hourly=[Hour(time="10:00", temp=25, rain=0, code=0)],
)
NEWS = [NewsItem(id="n1", title="Sensex climbs 500 points", source="Mint", url="https://example.com/a", topic="Markets")]
HOLIDAYS = [Holiday(id="h1", name="Christmas", date="2026-12-25", kind="Public holiday", days_away=22)]
BRIEF = {
    "headline": "A clear day and a rising market",
    "body": "You have a clear, dry day in Pune. The Sensex climbed 500 points, Mint reports.",
    "priorities": [{"id": "w", "title": "Clear and warm", "level": "high", "reason": "It shapes your plans."}],
}


@pytest.fixture
def replies(monkeypatch):
    async def weather(city):
        return WEATHER

    async def news(interests, feeds):
        return NEWS

    async def holidays(today):
        return HOLIDAYS

    monkeypatch.setattr(sources, "fetch_weather", weather)
    monkeypatch.setattr(sources, "fetch_news", news)
    monkeypatch.setattr(sources, "fetch_holidays", holidays)

    def script(*messages: AIMessage):
        SCRIPT[:] = messages

    return script


def events(response) -> list[tuple[str, object]]:
    out = []
    for block in response.text.strip().split("\n\n"):
        name, data = block.split("\n")
        out.append((name.removeprefix("event: "), json.loads(data.removeprefix("data: "))))
    return out


def test_brief_and_follow_up_share_the_session_memory(replies):
    replies(
        AIMessage("", tool_calls=[
            {"name": "get_weather", "args": {"city": "Pune, Maharashtra, IN"}, "id": "c1"},
            {"name": "get_news", "args": {"interests": ["Markets"]}, "id": "c2"},
            {"name": "get_holidays", "args": {}, "id": "c3"},
        ]),
        AIMessage("", tool_calls=[{"name": "Brief", "args": BRIEF, "id": "c4"}]),
        AIMessage("No umbrella needed today."),
    )
    client = TestClient(app)

    brief = events(client.post("/api/brief", json={"session_id": "session-123", "profile": PROFILE}))
    assert "City: Pune, Maharashtra, IN" in str(SEEN[-2])
    names = [name for name, _ in brief]
    assert names.index("get_weather") < names.index("brief")
    assert dict(brief)["get_holidays"][0]["name"] == "Christmas"
    assert dict(brief)["brief"]["priorities"][0]["id"] == "w"

    answer = events(client.post("/api/ask", json={"session_id": "session-123", "profile": PROFILE, "question": "Do I need an umbrella?"}))
    assert answer == [("answer", {"text": "No umbrella needed today."})]
    assert "A clear day and a rising market" in str(SEEN[-1])


def test_a_new_session_starts_with_no_memory(replies):
    replies(AIMessage("I can only help with today's brief, weather, holidays and news."))
    TestClient(app).post("/api/ask", json={"session_id": "session-456", "profile": PROFILE, "question": "Who are you?"})
    assert "A clear day" not in str(SEEN[-1])
    assert "About me: Shweta, in Pune, Maharashtra, IN" in str(SEEN[-1])


def test_a_tool_error_goes_back_to_the_agent(replies, monkeypatch):
    async def nowhere(city):
        raise ValueError("Couldn't find a place called Atlantis.")

    monkeypatch.setattr(sources, "fetch_weather", nowhere)
    replies(
        AIMessage("", tool_calls=[{"name": "get_weather", "args": {"city": "Atlantis"}, "id": "c1"}]),
        AIMessage("I couldn't find that city."),
    )
    out = events(TestClient(app).post("/api/ask", json={"session_id": "session-789", "profile": PROFILE, "question": "Weather in Atlantis?"}))
    assert out[-1] == ("answer", {"text": "I couldn't find that city."})
    assert "Couldn't find a place called Atlantis." in str(SEEN[-1])


GOOGLE_RSS = b"""<?xml version="1.0"?><rss version="2.0"><channel><title>Google News</title>
<item><title>Sensex climbs 500 points on bank rally - Mint</title><link>https://news.google.com/rss/articles/x</link><source url="https://livemint.com">Mint</source></item>
</channel></rss>"""
BBC_RSS = b"""<?xml version="1.0"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>BBC</title>
<item><title>Sensex climbs 500 points in bank rally</title><link>https://www.bbc.co.uk/news/1</link>
<media:thumbnail url="https://ichef.bbci.co.uk/ace/standard/240/x.jpg" width="240"/></item>
</channel></rss>"""


def test_the_same_story_from_two_outlets_is_merged():
    google = sources.parse_feed(GOOGLE_RSS, "Markets", 5)
    bbc = sources.parse_feed(BBC_RSS, "Markets", 5, "BBC News")
    assert google[0].title == "Sensex climbs 500 points on bank rally"
    [story] = sources.merge_duplicates(google + bbc)
    assert story.outlets == 2
    assert story.url == "https://www.bbc.co.uk/news/1"
    assert story.image == "https://ichef.bbci.co.uk/ace/standard/800/x.jpg"


ICS = """BEGIN:VCALENDAR
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261225
DESCRIPTION:Public holiday
SUMMARY:Christmas
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261224
DESCRIPTION:Observance\\nTo hide observances\\, go to Google Calendar Setting
 s > Holidays in India
SUMMARY:Christmas Eve
END:VEVENT
BEGIN:VEVENT
DTSTART;VALUE=DATE:20261102
DESCRIPTION:Public holiday
SUMMARY:Already gone
END:VEVENT
END:VCALENDAR""".replace("\n", "\r\n")


async def test_holidays_are_upcoming_and_in_date_order(monkeypatch):
    class FakeHttp:
        async def get(self, url):

            return httpx.Response(200, text=ICS, request=httpx.Request("GET", url))

    async def photos(names):
        return {"Christmas": "https://upload.wikimedia.org/Christmas.jpg"}

    monkeypatch.setattr(sources, "http", FakeHttp())
    monkeypatch.setattr(sources, "festival_images", photos)
    days = await sources.fetch_holidays(date(2026, 12, 3))
    assert [(d.id, d.name, d.kind, d.days_away) for d in days] == [
        ("h1", "Christmas Eve", "Observance", 21),
        ("h2", "Christmas", "Public holiday", 22),
    ]
    assert [d.image for d in days] == [None, "https://upload.wikimedia.org/Christmas.jpg"]


def test_numbers_are_spoken_in_words():
    assert speakable("30°C, 40% rain — UV 8, AQI 81") == "30 degrees Celsius, 40 percent rain, U V 8, air quality index 81"
