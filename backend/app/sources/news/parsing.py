import hashlib
import html
import re
from calendar import timegm
from datetime import UTC, datetime

import feedparser

from app.models.sources import NewsItem

IMG_SRC = re.compile(r'<img[^>]+src=["\']([^"\']+)', re.I)
TAG = re.compile(r"<[^>]+>")


def _clean_title(title: str, source: str) -> str:
    title = html.unescape(title).strip()
    if source and title.endswith(f" - {source}"):
        title = title[: -len(source) - 3].rstrip()
    return title


def _clean_summary(raw: str | None, title: str) -> str | None:
    if not raw:
        return None
    text = html.unescape(TAG.sub(" ", raw))
    text = re.sub(r"\s+", " ", text).strip()
    if not text or text.lower().startswith(title.lower()[:40]):
        return None
    if len(text) <= 280:
        return text
    cut = text[:280].rsplit(" ", 1)[0].rstrip(",;:–—-")
    return cut + "…"


def is_direct(url: str) -> bool:
    return not url.startswith(("https://news.google.com", "http://news.google.com"))


def extract_image(entry: dict) -> str | None:
    candidates: list[tuple[int, str]] = []
    for m in entry.get("media_content", []) or []:
        if m.get("url") and (m.get("medium", "image") == "image" or "image" in m.get("type", "")):
            candidates.append((int(m.get("width") or 0), m["url"]))
    for m in entry.get("media_thumbnail", []) or []:
        if m.get("url"):
            candidates.append((int(m.get("width") or 0), m["url"]))
    for enc in entry.get("enclosures", []) or []:
        if "image" in (enc.get("type") or "") and enc.get("href"):
            candidates.append((0, enc["href"]))
    if not candidates:
        html_blob = " ".join(c.get("value", "") for c in entry.get("content", []) or []) + (entry.get("summary") or "")
        if m := IMG_SRC.search(html_blob):
            candidates.append((0, m.group(1)))
    if not candidates:
        return None
    url = max(candidates, key=lambda c: c[0])[1]
    return re.sub(r"(ichef\.bbci\.co\.uk/ace/standard)/\d+/", r"\1/800/", html.unescape(url))


def parse_feed(content: bytes, topic: str, now: datetime, limit: int, source: str | None = None) -> list[NewsItem]:
    feed = feedparser.parse(content)
    items: list[NewsItem] = []
    for e in feed.entries[: limit * 2]:
        title = e.get("title")
        link = e.get("link")
        if not title or not link:
            continue
        source = source or (e.get("source") or {}).get("title") or feed.feed.get("title") or "Unknown"
        age = None
        if e.get("published_parsed"):
            published = datetime.fromtimestamp(timegm(e.published_parsed), tz=UTC)
            age = max(0.0, round((now - published).total_seconds() / 3600, 1))
        clean = _clean_title(title, source)
        items.append(
            NewsItem(
                id=hashlib.sha1(link.encode()).hexdigest()[:10],
                title=clean,
                source=source,
                url=link,
                topic=topic,
                summary=_clean_summary(e.get("summary"), clean),
                image=extract_image(e),
                age_hours=age,
            )
        )
        if len(items) >= limit:
            break
    return items


