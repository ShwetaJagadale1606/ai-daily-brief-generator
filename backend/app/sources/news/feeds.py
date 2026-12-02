import re
from urllib.parse import quote_plus

GN = "https://news.google.com/rss"
GN_PARAMS = "hl=en-US&gl=US&ceid=US:en"

TOP_STORIES = "Top stories"

FRONT_PAGES = [
    ("BBC News", "https://feeds.bbci.co.uk/news/rss.xml"),
    ("The Guardian", "https://www.theguardian.com/world/rss"),
]
_G = "https://www.theguardian.com/{}/rss"
_B = "https://feeds.bbci.co.uk/{}/rss.xml"
SECTION_FEEDS: dict[str, list[tuple[str, str]]] = {
    "ai": [("The Guardian", _G.format("technology/artificialintelligenceai")), ("BBC News", _B.format("news/technology"))],
    "tech": [("The Guardian", _G.format("technology")), ("BBC News", _B.format("news/technology"))],
    "markets": [("The Guardian", _G.format("business/stock-markets")), ("BBC News", _B.format("news/business"))],
    "business": [("The Guardian", _G.format("business")), ("BBC News", _B.format("news/business"))],
    "economy": [("The Guardian", _G.format("business/economics")), ("BBC News", _B.format("news/business"))],
    "startups": [("The Guardian", _G.format("technology")), ("BBC News", _B.format("news/business"))],
    "climate": [("The Guardian", _G.format("environment/climate-crisis")), ("BBC News", _B.format("news/science_and_environment"))],
    "science": [("The Guardian", _G.format("science")), ("BBC News", _B.format("news/science_and_environment"))],
    "space": [("The Guardian", _G.format("science/space"))],
    "health": [("The Guardian", _G.format("society/health")), ("BBC News", _B.format("news/health"))],
    "sport": [("The Guardian", _G.format("sport")), ("BBC Sport", _B.format("sport"))],
    "football": [("The Guardian", _G.format("football")), ("BBC Sport", _B.format("sport/football"))],
    "cricket": [("The Guardian", _G.format("sport/cricket")), ("BBC Sport", _B.format("sport/cricket"))],
    "politics": [("The Guardian", _G.format("politics")), ("BBC News", _B.format("news/politics"))],
    "design": [("The Guardian", _G.format("artanddesign/design"))],
    "film": [("The Guardian", _G.format("film")), ("BBC News", _B.format("news/entertainment_and_arts"))],
    "music": [("The Guardian", _G.format("music"))],
    "crypto": [("The Guardian", _G.format("technology/cryptocurrencies"))],
}
ALIASES = {
    "artificial intelligence": "ai", "machine learning": "ai", "technology": "tech", "stocks": "markets",
    "finance": "markets", "investing": "markets", "economics": "economy", "environment": "climate",
    "sports": "sport", "soccer": "football", "movies": "film", "cinema": "film", "bitcoin": "crypto",
    "startup": "startups", "venture capital": "startups", "medicine": "health",
}


def section_feeds(interest: str) -> list[tuple[str, str]]:
    key = interest.lower().strip()
    key = ALIASES.get(key, key)
    if key in SECTION_FEEDS:
        return SECTION_FEEDS[key]
    for word in re.findall(r"[a-z]+", key):
        if (w := ALIASES.get(word, word)) in SECTION_FEEDS:
            return SECTION_FEEDS[w]
    return []


def google_search_url(query: str) -> str:
    return f"{GN}/search?q={quote_plus(query + ' when:1d')}&{GN_PARAMS}"

