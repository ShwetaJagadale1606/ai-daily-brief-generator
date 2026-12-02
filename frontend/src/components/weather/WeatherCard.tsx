import type { WeatherReport } from "../../api/types";
import { mins, to12h } from "../../lib/format";
import { Card } from "../ui/Card";
import { DayPhaseCard } from "./DayPhaseCard";
import { nowcast, uvLabel } from "../../lib/weather";
import { WeatherIcon } from "./WeatherIcon";
import { WeatherSkeleton } from "./WeatherSkeleton";

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-paper-3 px-3 py-2.5">
      <p className="text-xs text-ink-3">{label}</p>
      <p className="mt-0.5 text-lg font-semibold leading-tight">{value}</p>
      <p className="text-xs text-ink-2">{sub}</p>
    </div>
  );
}

export function WeatherCard({ weather, location }: { weather: WeatherReport | null; location: string }) {
  if (!weather) return <WeatherSkeleton location={location} />;

  const city = weather.location.split(",")[0];
  const rainPeak = Math.max(0, ...weather.hourly.map((h) => h.precip_prob));
  const isDaytime = (hhmm: string) => mins(hhmm) >= mins(weather.sunrise) && mins(hhmm) < mins(weather.sunset);

  return (
    <Card title={`Weather in ${city}`}>
      <DayPhaseCard weather={weather} />

      <p className="mt-4 text-sm font-medium">{nowcast(weather)}</p>
      <p className="mt-0.5 text-xs text-ink-3">
        High {Math.round(weather.high)}° · Low {Math.round(weather.low)}° · Feels like {Math.round(weather.feels_like)}°
      </p>

      <ol className="mt-4 grid grid-cols-6 gap-1 text-center" aria-label="Next hours">
        {weather.hourly.slice(0, 6).map((h, i) => (
          <li key={h.time + i} className="flex flex-col items-center gap-0.5">
            <span className="text-xs text-ink-3">{i === 0 ? "Now" : to12h(h.time).replace(" ", "")}</span>
            <WeatherIcon code={h.code} day={isDaytime(h.time)} className="size-7" />
            <span className="text-sm font-medium">{Math.round(h.temp)}°</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Rain" value={`${rainPeak}%`} sub={rainPeak >= 50 ? "Take an umbrella" : "Peak chance"} />
        <Stat label="Air quality" value={weather.aqi != null ? String(weather.aqi) : "–"} sub={weather.aqi_label ?? "Unavailable"} />
        <Stat label="UV" value={weather.uv_max.toFixed(0)} sub={uvLabel(weather.uv_max)} />
      </div>

      <p className="mt-3 text-xs text-ink-3">
        Sunrise {to12h(weather.sunrise)} · Sunset {to12h(weather.sunset)}
      </p>

      {weather.alerts.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-rule pt-3">
          {weather.alerts.map((a) => (
            <li key={a} className="flex items-start gap-2 text-sm text-ink-2">
              <span className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-red" />
              {a}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
