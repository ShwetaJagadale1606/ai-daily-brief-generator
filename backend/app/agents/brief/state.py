from datetime import datetime
from typing import TypedDict

from app.models.brief import BriefResult, Ranking
from app.models.requests import BriefRequest
from app.models.sources import CalendarDay, NewsItem, WeatherReport


class BriefState(TypedDict, total=False):
    request: BriefRequest
    now: datetime
    weather: WeatherReport
    news: list[NewsItem]
    calendar: CalendarDay
    ranking: Ranking
    brief: BriefResult
