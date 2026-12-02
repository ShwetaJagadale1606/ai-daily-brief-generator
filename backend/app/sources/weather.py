import asyncio
from dataclasses import dataclass

import httpx

from app.models.sources import WeatherHour, WeatherReport

GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
AQI_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"

WMO = {
    0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Freezing fog",
    51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle",
    56: "Freezing drizzle", 57: "Freezing drizzle",
    61: "Light rain", 63: "Rain", 65: "Heavy rain",
    66: "Freezing rain", 67: "Freezing rain",
    71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
    80: "Rain showers", 81: "Rain showers", 82: "Violent rain showers",
    85: "Snow showers", 86: "Heavy snow showers",
    95: "Thunderstorm", 96: "Thunderstorm with hail", 99: "Thunderstorm with hail",
}


@dataclass
class Place:
    label: str
    latitude: float
    longitude: float
    timezone: str


def describe(code: int) -> str:
    return WMO.get(code, "Mixed conditions")


def _label(r: dict) -> str:
    parts = [r.get("name"), r.get("admin1"), r.get("country_code") or r.get("country")]
    out: list[str] = []
    for p in parts:
        if p and p not in out:
            out.append(p)
    return ", ".join(out)


async def geocode(client: httpx.AsyncClient, query: str, count: int = 5) -> list[Place]:
    name, *qualifiers = [p.strip() for p in query.split(",") if p.strip()]
    resp = await client.get(
        GEOCODE_URL, params={"name": name, "count": 10, "language": "en", "format": "json"}
    )
    resp.raise_for_status()
    results = resp.json().get("results") or []
    if not results:
        return []

    wanted = {q.lower() for q in qualifiers}
    results.sort(key=lambda r: 0 if wanted & {str(r.get(k, "")).lower() for k in ("admin1", "country", "country_code")} else 1)

    return [
        Place(label=_label(r), latitude=r["latitude"], longitude=r["longitude"], timezone=r.get("timezone", "auto"))
        for r in results[:count]
    ]


def aqi_label(aqi: int) -> str:
    for limit, label in ((50, "Good"), (100, "Moderate"), (150, "Unhealthy for some"), (200, "Unhealthy"), (300, "Very unhealthy")):
        if aqi <= limit:
            return label
    return "Hazardous"


async def fetch_aqi(client: httpx.AsyncClient, lat: float, lon: float) -> int | None:
    try:
        resp = await client.get(AQI_URL, params={"latitude": lat, "longitude": lon, "current": "us_aqi"})
        resp.raise_for_status()
        value = resp.json().get("current", {}).get("us_aqi")
        return int(value) if value is not None else None
    except (httpx.HTTPError, ValueError, TypeError):
        return None


def derive_alerts(
    *,
    hourly: list[WeatherHour],
    high: float,
    low: float,
    uv_max: float,
    wind: float,
) -> tuple[list[str], list[tuple[str, str, int]]]:
    alerts: list[str] = []
    sym = "°C"

    windows: list[tuple[str, str, int]] = []
    start: WeatherHour | None = None
    peak = 0
    prev: WeatherHour | None = None
    for h in hourly + [WeatherHour(time="--", temp=0, precip_prob=0, code=0, label="")]:
        if h.precip_prob >= 50:
            if start is None:
                start, peak = h, h.precip_prob
            peak = max(peak, h.precip_prob)
        elif start is not None and prev is not None:
            end_hour = (int(prev.time[:2]) + 1) % 24
            windows.append((start.time, f"{end_hour:02d}:00", peak))
            start = None
        prev = h
    for s, e, p in windows[:2]:
        kind = "Snow" if any(70 <= h.code <= 86 and h.code not in (80, 81, 82) for h in hourly if s <= h.time < e) else "Rain"
        alerts.append(f"{kind} likely {s}–{e} (peak {p}%)")

    if any(h.code >= 95 for h in hourly):
        alerts.append("Thunderstorms possible")
    if high >= 35:
        alerts.append(f"Heat: high of {round(high)}{sym}")
    if low <= 0:
        alerts.append(f"Freezing: low of {round(low)}{sym}")
    if high - low >= 12:
        alerts.append(f"Big swing today: {round(low)}{sym} to {round(high)}{sym}, dress in layers")
    if uv_max >= 8:
        alerts.append(f"Very high UV ({uv_max:.0f}) around midday")
    if wind >= 40:
        alerts.append(f"Strong wind ({round(wind)} km/h)")
    return alerts, windows


async def fetch_weather(client: httpx.AsyncClient, location: str) -> WeatherReport:
    places = await geocode(client, location, count=1)
    if not places:
        raise ValueError(f"Couldn't find a place called “{location}”.")
    place = places[0]

    params = {
        "latitude": place.latitude,
        "longitude": place.longitude,
        "current": "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
        "hourly": "temperature_2m,precipitation_probability,weather_code",
        "daily": "weather_code,temperature_2m_max,temperature_2m_min,"
        "precipitation_probability_max,uv_index_max,sunrise,sunset",
        "timezone": "auto",
        "forecast_days": 2,
    }
    resp, aqi = await asyncio.gather(
        client.get(FORECAST_URL, params=params), fetch_aqi(client, place.latitude, place.longitude)
    )
    resp.raise_for_status()
    data = resp.json()
    cur, hr, day = data["current"], data["hourly"], data["daily"]

    now_hour = cur["time"][:13]
    try:
        i0 = next(i for i, t in enumerate(hr["time"]) if t.startswith(now_hour))
    except StopIteration:
        i0 = 0
    hourly = [
        WeatherHour(
            time=hr["time"][i][11:16],
            temp=round(hr["temperature_2m"][i], 1),
            precip_prob=int(hr["precipitation_probability"][i] or 0),
            code=int(hr["weather_code"][i]),
            label=describe(int(hr["weather_code"][i])),
        )
        for i in range(i0, min(i0 + 18, len(hr["time"])))
    ]

    high, low = day["temperature_2m_max"][0], day["temperature_2m_min"][0]
    uv = float(day["uv_index_max"][0] or 0)
    alerts, windows = derive_alerts(
        hourly=hourly, high=high, low=low, uv_max=uv, wind=cur["wind_speed_10m"]
    )
    return WeatherReport(
        location=place.label,
        timezone=data.get("timezone", place.timezone),
        temp=round(cur["temperature_2m"], 1),
        feels_like=round(cur["apparent_temperature"], 1),
        high=round(high, 1),
        low=round(low, 1),
        condition=describe(int(cur["weather_code"])),
        code=int(cur["weather_code"]),
        wind=round(cur["wind_speed_10m"]),
        precip_prob_max=int(day["precipitation_probability_max"][0] or 0),
        uv_max=uv,
        sunrise=day["sunrise"][0][11:16],
        sunset=day["sunset"][0][11:16],
        hourly=hourly,
        alerts=alerts + ([f"Air quality {aqi_label(aqi).lower()} (AQI {aqi})"] if aqi and aqi > 100 else []),
        rain_windows=windows,
        aqi=aqi,
        aqi_label=aqi_label(aqi) if aqi is not None else None,
    )
