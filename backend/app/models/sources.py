from pydantic import BaseModel, Field

from app.models.requests import EventKind


class WeatherHour(BaseModel):
    time: str
    temp: float
    precip_prob: int
    code: int
    label: str


class WeatherReport(BaseModel):
    location: str
    timezone: str
    temp: float
    feels_like: float
    high: float
    low: float
    condition: str
    code: int
    wind: float
    precip_prob_max: int
    uv_max: float
    sunrise: str
    sunset: str
    hourly: list[WeatherHour]
    alerts: list[str]
    rain_windows: list[tuple[str, str, int]] = Field(default_factory=list)
    aqi: int | None = None
    aqi_label: str | None = None


class NewsItem(BaseModel):
    id: str
    title: str
    source: str
    url: str
    topic: str
    summary: str | None = None
    image: str | None = None
    age_hours: float | None = None
    coverage: int = 1
    signals: list[str] = Field(default_factory=list)
    prescore: int = 0


class ScheduledEvent(BaseModel):
    id: str
    title: str
    start: str
    end: str
    location: str | None = None
    kind: EventKind = "meeting"
    flags: list[str] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)


class CalendarDay(BaseModel):
    date: str
    simulated: bool
    events: list[ScheduledEvent]
