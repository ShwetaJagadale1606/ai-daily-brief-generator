from typing import Literal

from pydantic import BaseModel, Field

Tone = Literal["professional", "casual", "witty", "executive"]


class Profile(BaseModel):
    name: str = Field(min_length=1, max_length=40)
    location: str = Field(min_length=2, max_length=120)
    interests: list[str] = Field(default_factory=list, max_length=8)
    feeds: list[str] = Field(default_factory=list, max_length=5)
    tone: Tone = "professional"
    timezone: str = "Asia/Kolkata"


class BriefRequest(BaseModel):
    session_id: str = Field(min_length=8, max_length=64)
    profile: Profile


class AskRequest(BaseModel):
    session_id: str = Field(min_length=8, max_length=64)
    question: str = Field(min_length=1, max_length=500)


class StoryRequest(BaseModel):
    url: str = Field(max_length=2000)
    title: str = Field(max_length=400)
    source: str = ""
    teaser: str | None = None
    interests: list[str] = Field(default_factory=list)


class SpeechRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    tone: Tone = "professional"


class Hour(BaseModel):
    time: str
    temp: float
    rain: int
    code: int


class Weather(BaseModel):
    location: str
    temp: float
    feels_like: float
    high: float
    low: float
    condition: str
    code: int
    wind: float
    rain_chance: int
    uv_max: float
    aqi: int | None
    sunrise: str
    sunset: str
    hourly: list[Hour]


class NewsItem(BaseModel):
    id: str = ""
    title: str
    source: str
    url: str
    topic: str
    teaser: str | None = None
    image: str | None = None
    age_hours: float | None = None
    outlets: int = 1


class Holiday(BaseModel):
    id: str
    name: str
    date: str
    kind: str
    days_away: int
    image: str | None = None


class Priority(BaseModel):
    id: str = Field(description="The item's id from the tool results: w for the weather, h1, h2… for holidays, n1, n2… for news")
    title: str = Field(description="A short label for the item, at most 10 words")
    level: Literal["breaking", "high", "normal", "low"]
    reason: str = Field(description="One short sentence on why it ranks here")


class Brief(BaseModel):
    """Today's brief for the reader. Call it once, after checking the weather, news and holidays."""

    headline: str = Field(description="The headline, at most 12 words")
    body: str = Field(description="The brief: about 200 words of plain text in 2 to 4 short paragraphs")
    priorities: list[Priority] = Field(description="The 3 to 6 items that matter most today, most important first")


class StorySummary(BaseModel):
    """The summary of one news story."""

    summary: str = Field(description="2 or 3 short sentences, at most 60 words: what happened and what happens next")
    why: str = Field(description="One sentence on why it matters to this reader, or an empty string if it has no link to their interests")
