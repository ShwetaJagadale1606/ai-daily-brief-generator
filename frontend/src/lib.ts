import type { Profile, Tone } from "./api";

const KEY = "daybreak.profile.v2";

export const TONES: { id: Tone; label: string; blurb: string; sample: string }[] = [
  { id: "professional", label: "Professional", blurb: "Crisp and neutral", sample: "Clear skies over Pune; markets open higher." },
  { id: "casual", label: "Casual", blurb: "Warm and friendly", sample: "Lovely clear day out there, and the markets are perking up." },
  { id: "witty", label: "Witty", blurb: "Dry and playful", sample: "The sky cancelled every cloud. The markets did not cancel the drama." },
  { id: "executive", label: "Executive", blurb: "Bottom line first", sample: "Weather — clear, 30°. Markets — Sensex up. Holidays — Christmas in 3 weeks." },
];

export const SUGGESTED_INTERESTS = ["AI", "Markets", "Cricket", "Startups", "Climate", "Space", "Health", "Politics", "Football", "Design"];

const BLANK: Profile = { name: "", location: "Pune, Maharashtra, IN", interests: ["AI", "Markets", "Cricket"], feeds: [], tone: "professional" };

export function draftProfile(): Profile {
  let stored: Partial<Profile> = {};
  try {
    stored = JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    localStorage.removeItem(KEY);
  }
  const { name, location, interests, feeds, tone } = { ...BLANK, ...stored };
  return { name, location, interests, feeds, tone };
}

export function loadProfile(): Profile | null {
  const profile = draftProfile();
  return profile.name.trim() ? profile : null;
}

export const saveProfile = (profile: Profile) => localStorage.setItem(KEY, JSON.stringify(profile));
export const clearProfile = () => localStorage.removeItem(KEY);

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function relativeAge(hours: number | null): string {
  if (hours == null) return "";
  if (hours < 1) return `${Math.max(1, Math.round(hours * 60))} min ago`;
  if (hours < 24) return `${Math.round(hours)}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function to12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h >= 12 ? "PM" : "AM"}`;
}

export const longDate = (d = new Date()) => d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });

export const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const clock = (s: number) => {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

export const seconds = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`);
