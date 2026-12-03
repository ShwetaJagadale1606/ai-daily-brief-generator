import { useId } from "react";
import type { Weather } from "../api";
import { minutes, to12h } from "../lib";
import { Card } from "./ui";

type Sky = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

function skyOf(code: number): Sky {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  if (code >= 51) return "rain";
  return "cloudy";
}

function nowcast(w: Weather): string {
  const sky = skyOf(w.code);
  const kind = sky === "snow" ? "Snow" : "Rain";
  const first = w.hourly.findIndex((h) => h.rain >= 50);
  const peak = Math.max(0, ...w.hourly.map((h) => h.rain));
  if (sky === "storm") return "Thunderstorms around. Stay close to shelter.";
  if (first === 0) {
    const end = w.hourly.findIndex((h, i) => i > 0 && h.rain < 50);
    return end > 0 ? `${kind} now, easing around ${to12h(w.hourly[end].time)}.` : `${kind} on and off for hours.`;
  }
  if (first > 0) return `${kind} likely from ${to12h(w.hourly[first].time)}, peaking at ${peak}%.`;
  if (peak < 20) return `Dry for the next ${w.hourly.length} hours.`;
  return `Mostly dry, with a ${peak}% chance of showers at most.`;
}

const uvLabel = (uv: number) => (uv < 3 ? "Low" : uv < 6 ? "Moderate" : uv < 8 ? "High" : uv < 11 ? "Very high" : "Extreme");
const aqiLabel = (aqi: number) => (aqi <= 50 ? "Good" : aqi <= 100 ? "Moderate" : aqi <= 150 ? "Unhealthy for some" : aqi <= 200 ? "Unhealthy" : "Very unhealthy");


function WeatherIcon({ code, day = true, className = "size-32" }: { code: number; day?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const sky = skyOf(code);
  const dark = sky === "rain" || sky === "storm";
  const showSun = day && (sky === "clear" || sky === "partly");
  const showMoon = !day && (sky === "clear" || sky === "partly");
  const showCloud = sky !== "clear";
  const solo = sky === "clear";

  const cloud = (fill: string) => (
    <>
      <circle cx="46" cy="66" r="19" fill={fill} />
      <circle cx="69" cy="57" r="24" fill={fill} />
      <circle cx="89" cy="71" r="14" fill={fill} />
      <rect x="25" y="63" width="78" height="27" rx="13.5" fill={fill} />
    </>
  );

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}sun`} cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor="#FFF4B0" />
          <stop offset="0.45" stopColor="#FFD23F" />
          <stop offset="1" stopColor="#FF9F1C" />
        </radialGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#FFC93C" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFC93C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFCB45" />
          <stop offset="1" stopColor="#FF9A1F" />
        </linearGradient>
        <linearGradient id={`${id}cloud`} gradientUnits="userSpaceOnUse" x1="0" y1="32" x2="0" y2="92">
          {dark ? (
            <>
              <stop offset="0" stopColor="#EEF2F8" />
              <stop offset="0.5" stopColor="#B4C2D6" />
              <stop offset="1" stopColor="#7D90AC" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="0.45" stopColor="#E0F0FF" />
              <stop offset="1" stopColor="#92C7FF" />
            </>
          )}
        </linearGradient>
        <radialGradient id={`${id}hl`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8DBFF" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={`${id}bolt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE680" />
          <stop offset="1" stopColor="#FFA41C" />
        </linearGradient>
        <radialGradient id={`${id}moon`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFFBE6" />
          <stop offset="1" stopColor="#F2D27A" />
        </radialGradient>
        <mask id={`${id}crescent`}>
          <rect width="120" height="120" fill="#fff" />
          <circle cx={solo ? 74 : 86} cy={solo ? 46 : 34} r={solo ? 21 : 15} fill="#000" />
        </mask>
        <filter id={`${id}blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {showSun && (
        <g transform={solo ? "translate(60 58)" : "translate(78 42)"}>
          <circle r={solo ? 48 : 36} fill={`url(#${id}glow)`} />
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x="-3"
              y={solo ? -45 : -35}
              width="6"
              height={solo ? 11 : 9}
              rx="3"
              fill={`url(#${id}ray)`}
              transform={`rotate(${i * 45 + (solo ? 0 : 20)})`}
            />
          ))}
          <circle r={solo ? 27 : 20} fill={`url(#${id}sun)`} />
        </g>
      )}

      {showMoon && (
        <g>
          <circle cx={solo ? 60 : 76} cy={solo ? 58 : 42} r={solo ? 40 : 28} fill={`url(#${id}glow)`} opacity="0.6" />
          <circle cx={solo ? 60 : 76} cy={solo ? 58 : 42} r={solo ? 25 : 17} fill={`url(#${id}moon)`} mask={`url(#${id}crescent)`} />
        </g>
      )}

      {showCloud && (
        <g transform={sky === "fog" ? "translate(0 -8)" : undefined}>
          <g transform="translate(0 7)" opacity="0.32" filter={`url(#${id}blur)`}>
            {cloud(dark ? "#3A4C6B" : "#4A8FE7")}
          </g>
          {cloud(`url(#${id}cloud)`)}
          <ellipse cx="60" cy="47" rx="20" ry="10" fill={`url(#${id}hl)`} opacity="0.85" />
        </g>
      )}

      {sky === "rain" &&
        [42, 61, 80].map((x, i) => (
          <path key={x} d="M0 0c3 5 4.5 7.5 4.5 9.8a4.5 4.5 0 0 1-9 0C-4.5 7.5-3 5 0 0Z" fill={`url(#${id}drop)`} transform={`translate(${x} ${96 + (i % 2) * 6}) rotate(14)`} />
        ))}
      {sky === "snow" &&
        [44, 62, 80].map((x, i) => <circle key={x} cx={x} cy={100 + (i % 2) * 7} r="4" fill="#fff" stroke="#BFD8F5" strokeWidth="1.2" />)}
      {sky === "storm" && <path d="M64 84 52 104h10l-5 14 16-22H62l6-12Z" fill={`url(#${id}bolt)`} />}
      {sky === "fog" &&
        [
          [24, 96, 72],
          [34, 106, 58],
        ].map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="6" rx="3" fill="#E4EAF1" opacity="0.9" />)}
    </svg>
  );
}


type Phase = "night" | "dawn" | "day" | "dusk";

const PHASES: Record<Phase, { title: string; sky: string; glow: string; arc: [string, string]; orb: [string, string] }> = {
  night: {
    title: "Night",
    sky: "radial-gradient(120% 90% at 60% 115%, oklch(0.34 0.02 270), oklch(0.16 0.01 270) 60%, oklch(0.1 0 0))",
    glow: "oklch(0.5 0.02 270 / 0.45)",
    arc: ["oklch(1 0 0 / 0.15)", "oklch(1 0 0 / 0.7)"],
    orb: ["oklch(1 0 0)", "oklch(0.9 0.01 270)"],
  },
  dawn: {
    title: "Dawn",
    sky: "linear-gradient(165deg, oklch(0.55 0.13 305) 0%, oklch(0.66 0.15 15) 45%, oklch(0.78 0.13 55) 80%, oklch(0.86 0.1 80) 100%)",
    glow: "oklch(0.72 0.16 35 / 0.55)",
    arc: ["oklch(0.86 0.13 70)", "oklch(1 0 0 / 0.95)"],
    orb: ["oklch(0.99 0.03 90)", "oklch(0.82 0.15 60)"],
  },
  day: {
    title: "Day",
    sky: "linear-gradient(160deg, oklch(0.66 0.15 250) 0%, oklch(0.68 0.13 275) 55%, oklch(0.74 0.12 305) 100%)",
    glow: "oklch(0.66 0.15 255 / 0.5)",
    arc: ["oklch(1 0 0 / 0.95)", "oklch(0.86 0.12 70)"],
    orb: ["oklch(0.99 0.03 90)", "oklch(0.8 0.16 60)"],
  },
  dusk: {
    title: "Dusk",
    sky: "linear-gradient(165deg, oklch(0.42 0.12 290) 0%, oklch(0.58 0.16 350) 50%, oklch(0.72 0.15 45) 100%)",
    glow: "oklch(0.6 0.17 350 / 0.5)",
    arc: ["oklch(1 0 0 / 0.9)", "oklch(0.8 0.14 50)"],
    orb: ["oklch(0.98 0.04 80)", "oklch(0.75 0.17 45)"],
  },
};

function phaseOf(w: Weather): { phase: Phase; t: number } {
  const now = w.hourly[0] ? minutes(w.hourly[0].time) + new Date().getMinutes() : 12 * 60;
  const rise = minutes(w.sunrise);
  const set = minutes(w.sunset);
  if (now >= rise && now <= set) {
    const t = (now - rise) / Math.max(1, set - rise);
    return { phase: now < rise + 90 ? "dawn" : now > set - 90 ? "dusk" : "day", t };
  }
  const nightLength = 24 * 60 - (set - rise);
  const intoNight = now > set ? now - set : now + 24 * 60 - set;
  return { phase: now < rise && rise - now < 45 ? "dawn" : "night", t: Math.min(1, intoNight / nightLength) };
}

const SUBTITLE: Record<Phase, string> = { night: "Moon up", dawn: "Golden sun", day: "Sun high", dusk: "Sun setting" };

function DayPhaseCard({ weather }: { weather: Weather }) {
  const id = useId().replace(/:/g, "");
  const { phase, t } = phaseOf(weather);
  const p = PHASES[phase];
  const arc = "M -20 168 Q 160 -10 340 168";
  const x = (1 - t) * (1 - t) * -20 + 2 * (1 - t) * t * 160 + t * t * 340;
  const y = (1 - t) * (1 - t) * 168 + 2 * (1 - t) * t * -10 + t * t * 168;

  return (
    <div className="rounded-[1.75rem] bg-paper-2 p-1.5" style={{ boxShadow: `0 24px 48px -20px ${p.glow}, 0 0 0 1px var(--rule)` }}>
      <div className="grain relative isolate aspect-[16/9] overflow-hidden rounded-[1.4rem] text-white" style={{ background: p.sky }}>
        <svg viewBox="0 0 320 180" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
          <defs>
            <linearGradient id={`${id}arc`} x1="0" x2="1">
              <stop offset="0" stopColor={p.arc[0]} />
              <stop offset="1" stopColor={p.arc[1]} />
            </linearGradient>
            <radialGradient id={`${id}orb`}>
              <stop offset="0" stopColor={p.orb[0]} />
              <stop offset="0.55" stopColor={p.orb[0]} />
              <stop offset="1" stopColor={p.orb[1]} />
            </radialGradient>
            <radialGradient id={`${id}halo`}>
              <stop offset="0" stopColor={p.orb[1]} stopOpacity="0.7" />
              <stop offset="1" stopColor={p.orb[1]} stopOpacity="0" />
            </radialGradient>
            <filter id={`${id}soft`} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="6" />
            </filter>
          </defs>
          <path d={arc} fill="none" stroke={`url(#${id}arc)`} strokeWidth="16" strokeLinecap="round" opacity="0.55" filter={`url(#${id}soft)`} />
          <path d={arc} fill="none" stroke={`url(#${id}arc)`} strokeWidth="9" strokeLinecap="round" />
          <circle cx={x} cy={y} r="34" fill={`url(#${id}halo)`} />
          <circle cx={x} cy={y} r="12" fill={`url(#${id}orb)`} />
        </svg>

        <div className="relative flex items-start justify-between p-5">
          <div>
            <p className="text-2xl font-semibold leading-none tracking-[-0.02em] [text-shadow:0_1px_12px_oklch(0_0_0/0.2)]">{p.title}</p>
            <p className="mt-1.5 text-xs font-medium text-white/80">
              {weather.condition} · {SUBTITLE[phase]}
            </p>
          </div>
          <p className="text-2xl font-light leading-none tracking-[-0.03em] [text-shadow:0_1px_12px_oklch(0_0_0/0.2)]">
            {Math.round(weather.temp)}°C
          </p>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl bg-paper-3 px-3 py-2.5">
      <p className="text-xs text-ink-3">{label}</p>
      <p className="mt-0.5 text-lg font-semibold leading-tight">{value}</p>
      <p className="text-xs text-ink-2">{sub}</p>
    </div>
  );
}

export function WeatherCard({ weather, location, pending }: { weather: Weather | null; location: string; pending: boolean }) {
  if (!weather && !pending)
    return (
      <Card title={`Weather in ${location.split(",")[0]}`}>
        <p className="text-sm text-ink-2">The agent didn't check the weather for this brief.</p>
      </Card>
    );
  if (!weather)
    return (
      <Card title={`Weather in ${location.split(",")[0]}`}>
        <div aria-busy className="space-y-3">
          <div className="aspect-[16/9] rounded-[1.4rem] bg-paper-3" />
          <div className="skeleton h-4 w-48" />
          <div className="grid grid-cols-3 gap-2 pt-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-paper-3" />
            ))}
          </div>
        </div>
      </Card>
    );

  const daytime = (hhmm: string) => minutes(hhmm) >= minutes(weather.sunrise) && minutes(hhmm) < minutes(weather.sunset);
  return (
    <Card title={`Weather in ${weather.location.split(",")[0]}`}>
      <DayPhaseCard weather={weather} />

      <p className="mt-4 text-sm font-medium">{nowcast(weather)}</p>
      <p className="mt-0.5 text-xs text-ink-3">
        High {Math.round(weather.high)}° · Low {Math.round(weather.low)}° · Feels like {Math.round(weather.feels_like)}°
      </p>

      <ol className="mt-4 grid grid-cols-6 gap-1 text-center" aria-label="Next hours">
        {weather.hourly.slice(0, 6).map((h, i) => (
          <li key={h.time} className="flex flex-col items-center gap-0.5">
            <span className="text-xs text-ink-3">{i === 0 ? "Now" : to12h(h.time).replace(" ", "")}</span>
            <WeatherIcon code={h.code} day={daytime(h.time)} className="size-7" />
            <span className="text-sm font-medium">{Math.round(h.temp)}°</span>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat label="Rain" value={`${weather.rain_chance}%`} sub={weather.rain_chance >= 50 ? "Take an umbrella" : "Peak chance"} />
        <Stat label="Air quality" value={weather.aqi != null ? String(weather.aqi) : "–"} sub={weather.aqi != null ? aqiLabel(weather.aqi) : "Unavailable"} />
        <Stat label="UV" value={weather.uv_max.toFixed(0)} sub={uvLabel(weather.uv_max)} />
      </div>

      <p className="mt-3 text-xs text-ink-3">
        Sunrise {to12h(weather.sunrise)} · Sunset {to12h(weather.sunset)}
      </p>
    </Card>
  );
}
