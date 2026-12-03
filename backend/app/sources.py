import asyncio
import html
import re
from calendar import timegm
from datetime import UTC, date, datetime
from urllib.parse import quote_plus

import feedparser
import httpx

from app.models import Holiday, Hour, NewsItem, Weather

http = httpx.AsyncClient(timeout=8, follow_redirects=True, headers={"User-Agent": "Daybreak/0.1 (daily brief demo)"})

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
HOLIDAYS_URL = "https://calendar.google.com/calendar/ical/en.indian%23holiday%40group.v.calendar.google.com/public/basic.ics"
WIKIPEDIA_URL = "https://en.wikipedia.org/w/api.php"
GOOGLE_NEWS = "https://news.google.com/rss"
EDITION = "hl=en-IN&gl=IN&ceid=IN:en"

SKY = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Freezing fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 61: "Light rain", 63: "Rain", 65: "Heavy rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 80: "Rain showers", 81: "Rain showers", 82: "Violent rain showers",
    95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
}



def bbc(path: str) -> tuple[str, str]:
    return "BBC News", f"https://feeds.bbci.co.uk/{path}/rss.xml"


def guardian(path: str) -> tuple[str, str]:
    return "The Guardian", f"https://www.theguardian.com/{path}/rss"


FRONT_PAGES = [bbc("news"), guardian("world")]
SECTIONS = {
    "ai": [guardian("technology/artificialintelligenceai"), bbc("news/technology")],
    "tech": [guardian("technology"), bbc("news/technology")],
    "markets": [guardian("business/stock-markets"), bbc("news/business")],
    "business": [guardian("business"), bbc("news/business")],
    "startups": [guardian("technology"), bbc("news/business")],
    "climate": [guardian("environment/climate-crisis"), bbc("news/science_and_environment")],
    "science": [guardian("science"), bbc("news/science_and_environment")],
    "space": [guardian("science/space")],
    "health": [guardian("society/health"), bbc("news/health")],
    "politics": [guardian("politics"), bbc("news/politics")],
    "football": [guardian("football"), bbc("sport/football")],
    "cricket": [guardian("sport/cricket"), bbc("sport/cricket")],
    "design": [guardian("artanddesign/design")],
    "film": [guardian("film"), bbc("news/entertainment_and_arts")],
}
STOP_WORDS = {"a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has", "have", "in", "is", "it", "its", "of", "on", "or", "that", "the", "to", "was", "were", "will", "with", "after", "over", "new", "says", "amid", "into", "about"}


async def geocode(query: str, count: int = 5) -> list[dict]:
    name, *qualifiers = [part.strip() for part in query.split(",")]
    resp = await http.get(GEOCODE_URL, params={"name": name, "count": 10, "language": "en"})
    resp.raise_for_status()
    places = resp.json().get("results", [])
    wanted = {q.lower() for q in qualifiers if q}
    places.sort(key=lambda p: not wanted & {str(p.get(k, "")).lower() for k in ("admin1", "country", "country_code")})
    return [
        {"label": ", ".join(dict.fromkeys(x for x in (p["name"], p.get("admin1"), p.get("country_code")) if x)), "latitude": p["latitude"], "longitude": p["longitude"]}
        for p in places[:count]
    ]


async def fetch_weather(location: str) -> Weather:
    places = await geocode(location, 1)
    if not places:
        raise ValueError(f"Couldn't find a place called {location}.")
    place = places[0]
    where = {"latitude": place["latitude"], "longitude": place["longitude"]}
    forecast, air = await asyncio.gather(
        http.get(FORECAST_URL, params={
            **where,
            "timezone": "auto",
            "forecast_days": 2,
            "current": "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
            "hourly": "temperature_2m,precipitation_probability,weather_code",
            "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset",
        }),
        http.get(AIR_URL, params={**where, "current": "us_aqi"}),
    )
    forecast.raise_for_status()
    data = forecast.json()
    now, hours, day = data["current"], data["hourly"], data["daily"]
    first = hours["time"].index(now["time"][:13] + ":00")
    return Weather(
        location=place["label"],
        temp=now["temperature_2m"],
        feels_like=now["apparent_temperature"],
        high=day["temperature_2m_max"][0],
        low=day["temperature_2m_min"][0],
        condition=SKY.get(now["weather_code"], "Mixed conditions"),
        code=now["weather_code"],
        wind=now["wind_speed_10m"],
        rain_chance=day["precipitation_probability_max"][0] or 0,
        uv_max=day["uv_index_max"][0] or 0,
        aqi=air.json().get("current", {}).get("us_aqi") if air.is_success else None,
        sunrise=day["sunrise"][0][11:16],
        sunset=day["sunset"][0][11:16],
        hourly=[
            Hour(time=hours["time"][i][11:16], temp=hours["temperature_2m"][i], rain=hours["precipitation_probability"][i] or 0, code=hours["weather_code"][i])
            for i in range(first, first + 12)
        ],
    )


def google_news(query: str = "") -> str:
    return f"{GOOGLE_NEWS}/search?q={quote_plus(query + ' when:1d')}&{EDITION}" if query else f"{GOOGLE_NEWS}?{EDITION}"


def image_of(entry: dict) -> str | None:
    found = [(int(m.get("width") or 0), m["url"]) for m in entry.get("media_content", []) + entry.get("media_thumbnail", []) if m.get("url")]
    found += [(0, e["href"]) for e in entry.get("enclosures", []) if "image" in e.get("type", "") and e.get("href")]
    if not found and (m := re.search(r'<img[^>]+src="([^"]+)', entry.get("summary", ""))):
        found.append((0, m[1]))
    return re.sub(r"(ichef\.bbci\.co\.uk/ace/standard)/\d+/", r"\1/800/", html.unescape(max(found)[1])) if found else None


def parse_feed(content: bytes, topic: str, limit: int, source: str | None = None) -> list[NewsItem]:
    feed = feedparser.parse(content)
    items = []
    for entry in feed.entries[:limit]:
        if not entry.get("title") or not entry.get("link"):
            continue
        outlet = source or entry.get("source", {}).get("title") or feed.feed.get("title", "News")
        title = html.unescape(entry.title).removesuffix(f" - {outlet}").strip()
        teaser = re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", entry.get("summary", "")))).strip()
        published = entry.get("published_parsed")
        items.append(NewsItem(
            title=title,
            source=outlet,
            url=entry.link,
            topic=topic,
            teaser=teaser[:280] if teaser and not teaser.startswith(title[:40]) else None,
            image=image_of(entry),
            age_hours=round((datetime.now(UTC).timestamp() - timegm(published)) / 3600, 1) if published else None,
        ))
    return items


def words(title: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", title.lower()) if len(w) > 2 and w not in STOP_WORDS}


def merge_duplicates(items: list[NewsItem]) -> list[NewsItem]:
    kept: list[tuple[set[str], NewsItem]] = []
    for item in items:
        mine = words(item.title)
        twin = next((k for w, k in kept if mine and w and len(mine & w) / len(mine | w) >= 0.5), None)
        if twin is None:
            kept.append((mine, item))
            continue
        twin.outlets += 1
        twin.image = twin.image or item.image
        if twin.url.startswith("https://news.google.com"):
            twin.url = item.url
    return [item for _, item in kept]


async def read_feeds(jobs: list[tuple[str, str, int, str | None]]) -> list[NewsItem]:
    pages = await asyncio.gather(*(http.get(url) for _, url, _, _ in jobs), return_exceptions=True)
    items = []
    for (topic, _, limit, source), page in zip(jobs, pages, strict=True):
        if isinstance(page, httpx.Response) and page.is_success:
            items += parse_feed(page.content, topic, limit, source)
    stories = merge_duplicates(items)
    stories.sort(key=lambda s: (-s.outlets, s.age_hours if s.age_hours is not None else 99))
    return stories


async def fetch_news(interests: list[str], feeds: list[str], city: str) -> list[NewsItem]:
    jobs = [("Top stories", google_news(), 8, None)] + [("Top stories", url, 6, name) for name, url in FRONT_PAGES]
    jobs += [(topic, google_news(topic), 6, None) for topic in interests]
    jobs += [(topic, url, 4, name) for topic in interests for name, url in SECTIONS.get(topic.lower(), [])]
    jobs += [("Local", google_news(city.split(",")[0]), 4, None)] + [("Your feed", url, 6, None) for url in feeds]
    stories = await read_feeds(jobs)
    return [s.model_copy(update={"id": f"n{i}"}) for i, s in enumerate(stories[:24], 1)]


async def search_news(topic: str) -> list[NewsItem]:
    stories = await read_feeds([(topic, google_news(topic), 10, None)])
    return [s.model_copy(update={"id": f"s{i}"}) for i, s in enumerate(stories[:6], 1)]


async def festival_images(names: list[str]) -> dict[str, str]:
    choices = {name: [f"{name.split('/')[0].strip()} (India)", name.split("/")[0].strip()] for name in names}
    resp = await http.get(WIKIPEDIA_URL, params={
        "action": "query", "format": "json", "redirects": 1, "titles": "|".join(t for ts in choices.values() for t in ts),
        "prop": "pageimages", "piprop": "thumbnail", "pithumbsize": 900, "pilicense": "any",
    })
    query = resp.json().get("query", {}) if resp.is_success else {}
    renamed = {r["from"]: r["to"] for r in query.get("normalized", []) + query.get("redirects", [])}
    photos = {p["title"]: p["thumbnail"]["source"] for p in query.get("pages", {}).values() if "thumbnail" in p}

    def photo(title: str) -> str | None:
        while title in renamed:
            title = renamed[title]
        return photos.get(title)

    found = {}
    for name, titles in choices.items():
        for title in titles:
            if url := photo(title):
                found[name] = url
                break
    return found


async def fetch_holidays(today: date, count: int = 5) -> list[Holiday]:
    resp = await http.get(HOLIDAYS_URL)
    resp.raise_for_status()
    calendar = resp.text.replace("\r\n ", "").replace("\\,", ",")
    upcoming = []
    for event in re.findall(r"BEGIN:VEVENT(.*?)END:VEVENT", calendar, re.DOTALL):
        day = datetime.strptime(re.search(r"DTSTART;VALUE=DATE:(\d{8})", event)[1], "%Y%m%d").date()
        if day >= today:
            kind = "Public holiday" if "DESCRIPTION:Public holiday" in event else "Observance"
            upcoming.append((day, re.search(r"SUMMARY:(.*)", event)[1].strip(), kind))
    upcoming = sorted(upcoming)[:count]
    photos = await festival_images([name for _, name, _ in upcoming])
    return [
        Holiday(id=f"h{i}", name=name, date=day.isoformat(), kind=kind, days_away=(day - today).days, image=photos.get(name))
        for i, (day, name, kind) in enumerate(upcoming, 1)
    ]


async def read_article(url: str) -> str:
    if url.startswith("https://news.google.com"):
        return ""
    try:
        resp = await http.get(url, headers={"User-Agent": "Mozilla/5.0 (compatible; Daybreak/0.1)"})
    except httpx.HTTPError:
        return ""
    if not resp.is_success:
        return ""
    page = re.sub(r"<(script|style|nav|footer|header|aside|form)\b.*?</\1>", " ", resp.text, flags=re.IGNORECASE | re.DOTALL)
    paragraphs = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", p))).strip() for p in re.findall(r"<p\b[^>]*>(.*?)</p>", page, re.IGNORECASE | re.DOTALL)]
    return "\n".join(p for p in paragraphs if len(p) >= 60)[:6000]
