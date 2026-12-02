import { to12h } from "./format";
import type { WeatherReport } from "../api/types";

export type Sky = "clear" | "partly" | "cloudy" | "fog" | "rain" | "snow" | "storm";

export function skyOf(code: number): Sky {
  if (code <= 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  if (code >= 51) return "rain";
  return "cloudy";
}

export function nowcast(w: WeatherReport): string {
  const sky = skyOf(w.code);
  const kind = sky === "snow" ? "Snow" : "Rain";
  const first = w.hourly.findIndex((h) => h.precip_prob >= 50);
  const max = Math.max(0, ...w.hourly.map((h) => h.precip_prob));
  if (sky === "storm") return "Thunderstorms around. Stay close to shelter.";
  if ((sky === "rain" || sky === "snow") && first !== 0) {
    const clear = w.hourly.findIndex((h, i) => i > 0 && h.precip_prob < 25 && skyOf(h.code) !== sky);
    return clear > 0 ? `${w.condition} now, easing by ${to12h(w.hourly[clear].time)}.` : `${w.condition} on and off for the next few hours.`;
  }
  if (first === 0) {
    const end = w.hourly.findIndex((h, i) => i > 0 && h.precip_prob < 50);
    return end > 0 ? `${kind} now, easing around ${to12h(w.hourly[end].time)}.` : `${kind} on and off for hours.`;
  }
  if (first > 0) return `${kind} likely from ${to12h(w.hourly[first].time)}, peaking at ${max}%.`;
  if (max < 20) return `Dry for the next ${w.hourly.length} hours.`;
  return `Mostly dry, with a ${max}% chance of showers at most.`;
}

export function uvLabel(uv: number) {
  return uv < 3 ? "Low" : uv < 6 ? "Moderate" : uv < 8 ? "High" : uv < 11 ? "Very high" : "Extreme";
}
