import json

from langchain_core.tools import BaseTool, tool

from app.models.brief import BriefSnapshot
from app.sources.http_client import get_http
from app.sources.news.fetch import search_news as live_news_search


def _json(data: object) -> str:
    return json.dumps(data, ensure_ascii=False, default=str)


def make_tools(snap: BriefSnapshot) -> list[BaseTool]:
    news = {n.id: n for n in snap.news}

    @tool
    def get_brief() -> str:
        """Today's brief (headline and text) and today's stories in order of importance, with why each matters."""
        stories = [
            {"title": n.title, "source": n.source, "priority": item.priority, "why": item.reason, "in_brief": item.include, "url": n.url}
            for item in snap.ranking.items
            if (n := news.get(item.id))
        ]
        return _json({"headline": snap.brief.headline, "brief": snap.brief.body, "stories": stories})

    @tool
    def get_weather() -> str:
        """Today's weather: now, high/low, hourly outlook with rain chance, rain windows, UV, air quality, alerts."""
        return snap.weather.model_dump_json()

    @tool
    def get_schedule() -> str:
        """Today's calendar: events with times, place and flags (conflict, next, outdoor, weather-risk, done)."""
        return snap.calendar.model_dump_json()

    @tool
    async def search_news(query: str) -> str:
        """Search live news from the last day, for questions today's stories don't cover."""
        items = await live_news_search(get_http(), query, limit=5)
        return _json([{"title": i.title, "source": i.source, "age_hours": i.age_hours, "url": i.url} for i in items])

    return [get_brief, get_weather, get_schedule, search_news]
