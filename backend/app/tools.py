from datetime import date

from langchain_core.tools import tool

from app import sources
from app.models import Brief, StorySummary


def headlines(stories):
    return "\n".join(
        f"[{s.id}] {s.title} ({s.source}, {s.topic}, {f'{s.age_hours:.0f}h ago' if s.age_hours is not None else 'time unknown'}, {s.outlets} outlets)"
        for s in stories[:12]
    )


@tool(response_format="content_and_artifact")
async def get_weather(city: str):
    """Get today's weather and the next 12 hours' forecast. city: the reader's city exactly as written in their first message, such as "Pune, Maharashtra, IN"."""
    try:
        w = await sources.fetch_weather(city)
    except ValueError as exc:
        return f"{exc} Use the city from the reader's first message.", None
    hours = ", ".join(f"{h.time} {h.temp:.0f}°C rain {h.rain}%" for h in w.hourly[:8])
    summary = (
        f"[w] {w.location}: {w.temp:.0f}°C, feels like {w.feels_like:.0f}°C, {w.condition}. "
        f"High {w.high:.0f}°C, low {w.low:.0f}°C, rain chance up to {w.rain_chance}%, wind {w.wind:.0f} km/h, "
        f"UV up to {w.uv_max:.0f}, air quality index {w.aqi}. Sunrise {w.sunrise}, sunset {w.sunset}. Next hours: {hours}"
    )
    return summary, w.model_dump()


@tool(response_format="content_and_artifact")
async def get_news(interests: list[str], feeds: list[str] | None = None):
    """Get the latest headlines for the reader's interests and RSS feeds."""
    stories = await sources.fetch_news(interests, feeds or [])
    return headlines(stories), [s.model_dump() for s in stories]


@tool(response_format="content_and_artifact")
async def search_news(query: str):
    """Search today's news for something specific."""
    stories = await sources.search_news(query)
    return headlines(stories), [s.model_dump() for s in stories]


@tool(response_format="content_and_artifact")
async def get_holidays():
    """Get today's and the next public holidays and festivals in India."""
    days = await sources.fetch_holidays(date.today())
    summary = "\n".join(f"[{h.id}] {h.name}: {h.kind} on {h.date}, {'today' if h.days_away == 0 else f'in {h.days_away} days'}" for h in days)
    return summary, [h.model_dump() for h in days]


@tool
async def read_article(url: str):
    """Read the text of a news article from its URL."""
    return await sources.read_article(url) or "The article can't be read here. Use the headline and teaser."


@tool(args_schema=Brief, return_direct=True, response_format="content_and_artifact")
def write_brief(headline, body, priorities):
    """Hand in the finished brief. Call it once, after get_weather, get_news and get_holidays have returned."""
    return "Brief handed in.", Brief(headline=headline, body=body, priorities=priorities).model_dump()


@tool(args_schema=StorySummary, return_direct=True, response_format="content_and_artifact")
def write_summary(summary, why):
    """Hand in the finished story summary."""
    return "Summary handed in.", StorySummary(summary=summary, why=why).model_dump()
