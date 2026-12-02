from typing import Literal

from pydantic import BaseModel, Field, field_validator

Tone = Literal["professional", "casual", "witty", "executive"]
EventKind = Literal["meeting", "personal", "deadline", "travel"]


class CalendarEventIn(BaseModel):
    id: str | None = None
    title: str = Field(min_length=1, max_length=120)
    start: str = Field(pattern=r"^\d{1,2}:\d{2}$", description="Local time HH:MM")
    end: str | None = Field(default=None, pattern=r"^\d{1,2}:\d{2}$")
    location: str | None = Field(default=None, max_length=120)
    kind: EventKind = "meeting"


class BriefRequest(BaseModel):
    name: str | None = Field(default=None, max_length=40)
    location: str = Field(min_length=1, max_length=120)
    interests: list[str] = Field(default_factory=list, max_length=8)
    feeds: list[str] = Field(default_factory=list, max_length=5)
    events: list[CalendarEventIn] = Field(default_factory=list, max_length=12)
    tone: Tone = "professional"
    timezone: str = "UTC"

    @field_validator("interests")
    @classmethod
    def _clean_interests(cls, v: list[str]) -> list[str]:
        seen: list[str] = []
        for item in v:
            s = item.strip()[:40]
            if s and s.lower() not in {x.lower() for x in seen}:
                seen.append(s)
        return seen

    @field_validator("feeds")
    @classmethod
    def _clean_feeds(cls, v: list[str]) -> list[str]:
        return [u.strip() for u in v if u.strip().startswith(("http://", "https://"))]


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    tone: Tone = "professional"


class StorySummaryRequest(BaseModel):
    url: str = Field(min_length=8, max_length=2000)
    title: str = Field(min_length=1, max_length=400)
    source: str = Field(default="", max_length=120)
    teaser: str | None = Field(default=None, max_length=2000)
    interests: list[str] = Field(default_factory=list, max_length=8)
