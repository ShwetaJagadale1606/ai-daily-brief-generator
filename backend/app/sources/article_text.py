import html
import re

import httpx

from app.sources.news.parsing import is_direct

UA = "Mozilla/5.0 (compatible; DaybreakBrief/0.1; article reader)"
MAX_BYTES = 1_500_000
MAX_CHARS = 6000

DROP = re.compile(r"<(script|style|noscript|svg|nav|footer|header|aside|form)\b.*?</\1>", re.I | re.S)
PARAGRAPH = re.compile(r"<p\b[^>]*>(.*?)</p>", re.I | re.S)
TAG = re.compile(r"<[^>]+>")
META_DESC = re.compile(r'<meta[^>]+(?:property|name)=["\'](?:og:description|description)["\'][^>]+content=["\']([^"\']+)', re.I)


def extract_text(page: str) -> str:
    page = DROP.sub(" ", page)
    paragraphs = []
    for raw in PARAGRAPH.findall(page):
        text = re.sub(r"\s+", " ", html.unescape(TAG.sub(" ", raw))).strip()
        if len(text) >= 60 and not text.lower().startswith(("copyright", "©", "sign up", "subscribe")):
            paragraphs.append(text)
    text = "\n".join(paragraphs)
    if len(text) < 200 and (m := META_DESC.search(page)):
        text = (html.unescape(m.group(1)) + "\n" + text).strip()
    return text[:MAX_CHARS]


async def fetch_article_text(client: httpx.AsyncClient, url: str, timeout: float = 6.0) -> str:
    if not is_direct(url):
        return ""
    try:
        async with client.stream("GET", url, headers={"User-Agent": UA, "Accept": "text/html"}, timeout=timeout) as resp:
            if resp.status_code >= 400 or "html" not in resp.headers.get("content-type", "html"):
                return ""
            buf = b""
            async for chunk in resp.aiter_bytes():
                buf += chunk
                if len(buf) > MAX_BYTES:
                    break
    except httpx.HTTPError:
        return ""
    return extract_text(buf.decode("utf-8", "ignore"))
