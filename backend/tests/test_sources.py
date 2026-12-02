from datetime import datetime

from app.models.requests import CalendarEventIn
from app.models.sources import NewsItem, WeatherHour
from app.sources.calendar import analyse_day, annotate_weather_risk, simulate_events
from app.sources.news.feeds import section_feeds
from app.sources.news.parsing import extract_image
from app.sources.news.signals import dedupe, score
from app.sources.weather import derive_alerts
from tests.fakes import weather as fake_weather


def news(title: str, age: float = 1.0, topic: str = "AI") -> NewsItem:
    return NewsItem(id=title[:8], title=title, source="X", url="https://x", topic=topic, age_hours=age)


def test_dedupe_merges_same_story_and_counts_outlets():
    items = dedupe([
        news("Central bank holds interest rates steady, signals spring cuts"),
        news("Central bank holds rates steady and signals spring cuts"),
        news("Football final set after extra-time thriller"),
    ])
    assert len(items) == 2
    assert items[0].coverage == 2


def test_prescore_rewards_breaking_fresh_and_penalises_soft_news():
    breaking = score(news("Breaking: grid outage across the city", age=0.5), interest=False)
    soft = score(news("12 gadgets worth buying this season", age=20), interest=False)
    assert breaking.prescore >= 70 and "breaking language" in breaking.signals
    assert soft.prescore < 30 and "soft news" in soft.signals


def test_rain_window_and_swing_alerts():
    hours = [WeatherHour(time=f"{h:02d}:00", temp=10, precip_prob=p, code=61 if p > 50 else 3, label="")
             for h, p in zip(range(14, 22), [10, 20, 60, 80, 70, 30, 10, 5], strict=True)]
    alerts, windows = derive_alerts(hourly=hours, high=22, low=6, uv_max=2, wind=10)
    assert windows == [("16:00", "19:00", 80)]
    assert any(a.startswith("Rain likely 16:00–19:00") for a in alerts)
    assert any("swing" in a for a in alerts)


def test_calendar_flags_conflicts_and_weather_risk():
    now = datetime(2026, 12, 1, 8, 0)
    events = [
        CalendarEventIn(title="1:1", start="15:00", end="15:30"),
        CalendarEventIn(title="Vendor demo", start="15:15", end="16:00"),
        CalendarEventIn(title="Evening run", start="18:30", end="19:30", kind="personal", location="Riverside trail"),
    ]
    day = analyse_day(events, now, simulated=False)
    assert [e.flags.count("conflict") for e in day.events[:2]] == [1, 1]
    weather = fake_weather()
    weather.rain_windows = [("18:00", "20:00", 75)]
    annotate_weather_risk(day, weather)
    assert "weather-risk" in day.events[2].flags


def test_simulated_calendar_is_deterministic_per_day():
    d = datetime(2026, 12, 1, 7, 0)
    assert [e.title for e in simulate_events(d)] == [e.title for e in simulate_events(d)]


def test_extract_image_prefers_largest_and_upscales_bbc():
    entry = {"media_thumbnail": [{"url": "https://ichef.bbci.co.uk/ace/standard/240/cpsprodpb/x.jpg"}]}
    assert extract_image(entry) == "https://ichef.bbci.co.uk/ace/standard/800/cpsprodpb/x.jpg"
    entry = {"media_content": [{"url": "https://i/a.jpg", "width": "140", "medium": "image"}, {"url": "https://i/b.jpg", "width": "460", "medium": "image"}]}
    assert extract_image(entry) == "https://i/b.jpg"
    assert extract_image({"summary": '<p><img src="https://i/c.png"></p>'}) == "https://i/c.png"


def test_merge_lends_publisher_image_and_url_to_aggregated_copy():
    a = news("Central bank holds interest rates steady, signals spring cuts")
    a.url = "https://news.google.com/rss/articles/abc"
    b = news("Central bank holds rates steady and signals spring cuts")
    b.url, b.image = "https://www.bbc.co.uk/news/1", "https://ichef/1.jpg"
    merged = dedupe([a, b])
    assert len(merged) == 1 and merged[0].image == "https://ichef/1.jpg" and merged[0].url.startswith("https://www.bbc")


def test_interest_router_matches_aliases_and_compound_topics():
    assert section_feeds("AI") and section_feeds("Artificial Intelligence") == section_feeds("ai")
    assert section_feeds("AI & robotics") == section_feeds("ai")
    assert section_feeds("Soccer") == section_feeds("football")
    assert section_feeds("Knitting") == []
