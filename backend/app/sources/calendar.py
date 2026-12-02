import random
import re
from datetime import datetime

from app.models.requests import CalendarEventIn
from app.models.sources import CalendarDay, ScheduledEvent, WeatherReport

OUTDOOR = re.compile(
    r"\b(run|walk|jog|park|bike|cycle|hike|picnic|market|football|soccer|tennis|golf|outdoor|"
    r"commute|flight|airport|drive|game|match|beach|trail)\b",
    re.I,
)

WEEKDAY_POOL = [
    ("11:00", "12:00", "Quarterly roadmap review", "meeting", "Room 4B"),
    ("12:30", "13:15", "Lunch with Sam", "personal", "Café Rio"),
    ("15:00", "15:30", "1:1 with your manager", "meeting", None),
    ("15:15", "16:00", "Vendor demo: analytics platform", "meeting", "Video call"),
    ("17:00", "17:00", "Expense report due", "deadline", None),
    ("18:30", "19:30", "Evening run", "personal", "Riverside trail"),
    ("08:00", "08:45", "Coffee with a recruiter", "personal", "Blue Door Café"),
    ("14:00", "15:00", "Design critique", "meeting", "Studio"),
]
WEEKEND_POOL = [
    ("09:30", "10:30", "Farmers market", "personal", "Main Street"),
    ("12:30", "14:00", "Brunch with friends", "personal", "Juniper"),
    ("16:00", "17:30", "Five-a-side football", "personal", "City park"),
    ("19:30", "22:00", "Movie night", "personal", None),
]


def _mins(hhmm: str) -> int:
    h, m = hhmm.split(":")
    return int(h) * 60 + int(m)


def _hhmm(m: int) -> str:
    m = max(0, min(m, 24 * 60 - 1))
    return f"{m // 60:02d}:{m % 60:02d}"


def simulate_events(today: datetime) -> list[CalendarEventIn]:
    rng = random.Random(today.date().toordinal())
    if today.weekday() >= 5:
        picks = rng.sample(WEEKEND_POOL, k=3)
    else:
        picks = [("09:30", "09:45", "Team stand-up", "meeting", None)]
        pool = WEEKDAY_POOL[:]
        rng.shuffle(pool)
        picks += pool[:4]
        if rng.random() < 0.7 and not any(p[2].startswith("1:1") for p in picks):
            picks.append(WEEKDAY_POOL[2])
            picks.append(WEEKDAY_POOL[3])
    seen: set[str] = set()
    events = []
    for i, (s, e, title, kind, loc) in enumerate(picks):
        if title in seen:
            continue
        seen.add(title)
        events.append(CalendarEventIn(id=f"sim{i}", title=title, start=s, end=e, kind=kind, location=loc))
    return events


def analyse_day(events: list[CalendarEventIn], now: datetime, simulated: bool) -> CalendarDay:
    now_m = now.hour * 60 + now.minute
    rows = []
    for ev in events:
        start = _mins(ev.start)
        end = max(start, _mins(ev.end) if ev.end else start + (0 if ev.kind == "deadline" else 30))
        rows.append((start, end, ev))
    rows.sort(key=lambda r: r[0])

    out: list[ScheduledEvent] = []
    next_found = False
    for i, (start, end, ev) in enumerate(rows):
        flags: list[str] = []
        notes: list[str] = []
        clash = next((ev2 for j, (s2, e2, ev2) in enumerate(rows) if j != i and start < e2 and s2 < end), None)
        if clash:
            flags.append("conflict")
            notes.append(f"Overlaps “{clash.title}” ({clash.start})")
        if start < 8 * 60 + 30:
            flags.append("early")
        if end < now_m:
            flags.append("done")
        elif start <= now_m < end:
            flags.append("now")
        if start >= now_m and not next_found:
            flags.insert(0, "next")
            next_found = True
        if ev.kind in ("personal", "travel") and OUTDOOR.search(f"{ev.title} {ev.location or ''}"):
            flags.append("outdoor")
        out.append(ScheduledEvent(id=f"e{i + 1}", title=ev.title, start=_hhmm(start), end=_hhmm(end),
                                  location=ev.location, kind=ev.kind, flags=flags, notes=notes))
    return CalendarDay(date=now.strftime("%A, %B %-d"), simulated=simulated, events=out)


def annotate_weather_risk(day: CalendarDay, weather: WeatherReport | None) -> CalendarDay:
    if not weather or not weather.rain_windows:
        return day
    for ev in day.events:
        if "outdoor" not in ev.flags or "done" in ev.flags:
            continue
        for s, e, peak in weather.rain_windows:
            if _mins(ev.start) < _mins(e if e != "00:00" else "23:59") and _mins(s) < max(_mins(ev.end), _mins(ev.start) + 1):
                if "weather-risk" not in ev.flags:
                    ev.flags.append("weather-risk")
                    ev.notes.append(f"Rain likely {s}–{e} ({peak}%)")
    return day
