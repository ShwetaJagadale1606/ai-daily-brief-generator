import { useId } from "react";
import type { WeatherReport } from "../../api/types";
import { mins } from "../../lib/format";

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

function phaseOf(w: WeatherReport): { phase: Phase; t: number } {
  const now = w.hourly[0] ? mins(w.hourly[0].time) + new Date().getMinutes() : 12 * 60;
  const rise = mins(w.sunrise);
  const set = mins(w.sunset);
  if (now >= rise && now <= set) {
    const t = (now - rise) / Math.max(1, set - rise);
    return { phase: now < rise + 90 ? "dawn" : now > set - 90 ? "dusk" : "day", t };
  }
  const nightLength = 24 * 60 - (set - rise);
  const intoNight = now > set ? now - set : now + 24 * 60 - set;
  return { phase: now < rise && rise - now < 45 ? "dawn" : "night", t: Math.min(1, intoNight / nightLength) };
}

const SUBTITLE: Record<Phase, string> = { night: "Moon up", dawn: "Golden sun", day: "Sun high", dusk: "Sun setting" };

export function DayPhaseCard({ weather }: { weather: WeatherReport }) {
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
