import re

from app.models.sources import NewsItem
from app.sources.news.feeds import TOP_STORIES
from app.sources.news.parsing import is_direct

BREAKING = re.compile(r"\b(breaking|live(?=:)|live updates?|just in|developing|urgent)\b", re.I)
SOFT = re.compile(r"\b(best \w+ (?:to|for)|top \d+|\d+ (?:best|ways|things|gadgets)|deals?|how to|quiz|horoscope|opinion|review:)\b", re.I)
STOP = set(
    "a an and are as at be by for from has have in is it its of on or that the to was were will with "
    "after over new says say said amid into about more than up out".split()
)

def _tokens(title: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", title.lower()) if len(w) > 2 and w not in STOP}


def _similar(a: set[str], b: set[str]) -> bool:
    if not a or not b:
        return False
    return len(a & b) / len(a | b) >= 0.5


def score(item: NewsItem, *, interest: bool) -> NewsItem:
    signals = []
    if BREAKING.search(item.title):
        signals.append("breaking language")
    if item.age_hours is not None and item.age_hours < 6:
        signals.append("under 6h old")
    if item.coverage > 1:
        signals.append(f"{item.coverage} outlets")
    if interest:
        signals.append("matches interest")
    if SOFT.search(item.title):
        signals.append("soft news")
    s = 40 + 20 * ("breaking language" in signals) + 10 * ("under 6h old" in signals) + min(24, 8 * (item.coverage - 1)) + 10 * interest - 20 * ("soft news" in signals)
    item.prescore, item.signals = max(0, min(100, s)), signals
    return item


def dedupe(items: list[NewsItem]) -> list[NewsItem]:
    kept: list[tuple[set[str], NewsItem]] = []
    for item in items:
        toks = _tokens(item.title)
        for ktoks, k in kept:
            if _similar(toks, ktoks):
                k.coverage += 1
                if k.topic == TOP_STORIES and item.topic != TOP_STORIES:
                    k.topic = item.topic
                if not k.image and item.image:
                    k.image = item.image
                if not is_direct(k.url) and is_direct(item.url):
                    k.url = item.url
                break
        else:
            kept.append((toks, item))
    return [k for _, k in kept]


