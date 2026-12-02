import asyncio
from datetime import UTC, datetime

import httpx

from app.models.sources import NewsItem
from app.sources.news.feeds import (
    FRONT_PAGES,
    GN,
    GN_PARAMS,
    TOP_STORIES,
    google_search_url,
    section_feeds,
)
from app.sources.news.parsing import parse_feed
from app.sources.news.signals import dedupe, score

PER_TOPIC = 6
MAX_STORIES = 24


async def _fetch(client: httpx.AsyncClient, url: str) -> bytes:
    resp = await client.get(url)
    resp.raise_for_status()
    return resp.content


async def fetch_news(
    client: httpx.AsyncClient,
    *,
    interests: list[str],
    feeds: list[str],
    city: str | None,
    now: datetime | None = None,
) -> list[NewsItem]:
    now = now or datetime.now(UTC)
    jobs: list[tuple[str, str, int, str | None]] = [(TOP_STORIES, f"{GN}?{GN_PARAMS}", PER_TOPIC + 2, None)]
    jobs += [(TOP_STORIES, url, PER_TOPIC, name) for name, url in FRONT_PAGES]
    jobs += [(t, google_search_url(t), PER_TOPIC, None) for t in interests]
    jobs += [(t, url, 4, name) for t in interests for name, url in section_feeds(t)]
    if city:
        jobs.append((f"Local · {city}", google_search_url(city), 4, None))
    jobs += [(f"Feed · {url.split('/')[2]}", url, PER_TOPIC, None) for url in feeds]

    results = await asyncio.gather(*(_fetch(client, url) for _, url, _, _ in jobs), return_exceptions=True)

    raw: list[NewsItem] = []
    for (topic, _url, limit, source), res in zip(jobs, results, strict=True):
        if not isinstance(res, BaseException):
            raw.extend(parse_feed(res, topic, now, limit, source))

    interest_set = {i.lower() for i in interests}
    merged = dedupe(raw)
    scored = [score(i, interest=i.topic.lower() in interest_set) for i in merged]
    scored.sort(key=lambda i: i.prescore, reverse=True)
    return [item.model_copy(update={"id": f"n{n}"}) for n, item in enumerate(scored[:MAX_STORIES], start=1)]


async def search_news(client: httpx.AsyncClient, query: str, limit: int = 5) -> list[NewsItem]:
    content = await _fetch(client, google_search_url(query))
    items = dedupe(parse_feed(content, query, datetime.now(UTC), limit * 2))
    return [score(i, interest=True) for i in items][:limit]
