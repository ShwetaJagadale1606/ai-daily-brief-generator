import json

import pytest
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

import app.api.news_routes as news_routes
from app.api.dependencies import optional_llms
from app.main import app
from tests.fakes import make_llms

REQ = {"location": "Testville", "interests": ["AI", "Markets"], "tone": "casual"}


def parse_sse(text: str) -> list[tuple[str, dict]]:
    out = []
    for block in text.strip().split("\n\n"):
        lines = dict(line.split(": ", 1) for line in block.splitlines())
        out.append((lines["event"], json.loads(lines["data"])))
    return out


@pytest.fixture
def client():
    yield TestClient(app)
    app.dependency_overrides.clear()


def test_brief_stream_then_a_question_that_uses_a_tool(client):
    answers = [
        AIMessage("", tool_calls=[{"name": "get_weather", "args": {}, "id": "call_1"}]),
        AIMessage("Carry an umbrella after five."),
    ]
    app.dependency_overrides[optional_llms] = lambda: make_llms(answers=answers)

    events = parse_sse(client.post("/api/brief/stream", json=REQ).text)
    assert events[0] == ("start", {"steps": ["gather", "rank", "write"]})
    assert events[-1][0] == "done"
    names = [e for e, _ in events]
    assert {"weather", "news", "calendar", "ranking", "token", "brief"} <= set(names)
    finished = [d["node"] for e, d in events if e == "step" and d["status"] == "done"]
    assert finished == ["gather", "rank", "write"]
    assert names.index("ranking") < names.index("token") < names.index("brief")
    snapshot = events[-1][1]["snapshot"]

    body = {"question": "Do I need an umbrella?", "snapshot": snapshot, "history": []}
    events = parse_sse(client.post("/api/ask/stream", json=body).text)
    tools = [d for e, d in events if e == "tool"]
    assert [(t["name"], t["status"]) for t in tools] == [("get_weather", "running"), ("get_weather", "done")]
    assert events[-1] == ("answer", {"text": "Carry an umbrella after five."})


def test_missing_groq_key_is_reported_as_a_stream_event(client):
    app.dependency_overrides[optional_llms] = lambda: None
    events = parse_sse(client.post("/api/brief/stream", json=REQ).text)
    assert len(events) == 1 and events[0][0] == "error" and events[0][1]["code"] == "llm_not_configured"


def test_story_summary_reads_the_article(client, monkeypatch):
    async def fake_article(_client, _url):
        return "Officials said the outage began overnight and affected payment apps across the region. " * 6

    monkeypatch.setattr(news_routes, "fetch_article_text", fake_article)
    app.dependency_overrides[optional_llms] = lambda: make_llms(answers=[AIMessage("SUMMARY: Payments were down overnight.\nWHY: You follow tech.")])

    resp = client.post("/api/news/summary", json={"url": "https://www.bbc.co.uk/news/1", "title": "Outage hits payments", "source": "BBC News", "interests": ["Tech"]})
    assert resp.json() == {"summary": "Payments were down overnight.", "why": "You follow tech.", "basis": "article"}


def test_article_text_keeps_paragraphs_and_drops_scripts():
    from app.sources.article_text import extract_text

    page = "<script>var x = 1;</script><p>Short.</p><p>" + "Real article sentence with enough length to count. " * 3 + "</p>"
    text = extract_text(page)
    assert "Real article sentence" in text and "var x" not in text and "Short." not in text
