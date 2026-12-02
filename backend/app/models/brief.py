from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.models.requests import BriefRequest, Tone
from app.models.sources import CalendarDay, NewsItem, WeatherReport

Priority = Literal["breaking", "high", "normal", "low"]


class RankedItem(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str = Field(description="The item's id exactly as given, e.g. n3, e2, w")
    priority: Priority = Field(description="breaking | high | normal | low")
    include: bool = Field(description="True if it deserves space in the brief")
    reason: str = Field(description="Why it matters to this reader today, max 16 words")


class Ranking(BaseModel):
    model_config = ConfigDict(extra="forbid")

    lead: str = Field(description="Id of the single item the brief should open with")
    lead_reason: str = Field(description="One sentence: why this leads today")
    items: list[RankedItem] = Field(description="At most 12 items, most important first")


class BriefResult(BaseModel):
    brief_id: str
    headline: str
    body: str
    word_count: int
    tone: Tone
    generated_at: datetime


class BriefSnapshot(BaseModel):
    request: BriefRequest
    weather: WeatherReport
    news: list[NewsItem]
    calendar: CalendarDay
    ranking: Ranking
    brief: BriefResult


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=4000)


class AskRequest(BaseModel):
    question: str = Field(min_length=1, max_length=500)
    snapshot: BriefSnapshot
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)
