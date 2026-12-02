import asyncio

from app.agents.brief.state import BriefState
from app.sources.calendar import analyse_day, annotate_weather_risk, simulate_events
from app.sources.http_client import get_http
from app.sources.news.fetch import fetch_news
from app.sources.weather import fetch_weather


async def gather(state: BriefState) -> BriefState:
    req, now = state["request"], state["now"]
    city = req.location.split(",")[0].strip()
    weather, news = await asyncio.gather(
        fetch_weather(get_http(), req.location),
        fetch_news(get_http(), interests=req.interests, feeds=req.feeds, city=city),
    )
    calendar = analyse_day(req.events or simulate_events(now), now, simulated=not req.events)
    annotate_weather_risk(calendar, weather)
    return {"weather": weather, "news": news, "calendar": calendar}
