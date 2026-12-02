import type { BriefRequest, CalendarEventIn, Tone } from "../api/types";

export interface Profile {
  name: string;
  location: string;
  interests: string[];
  feeds: string[];
  events: CalendarEventIn[];
  tone: Tone;
}

const KEY = "daybreak.profile.v2";

export const TONES: { id: Tone; label: string; blurb: string; sample: string }[] = [
  { id: "professional", label: "Professional", blurb: "Crisp and neutral", sample: "Markets open higher; rain arrives after four." },
  { id: "casual", label: "Casual", blurb: "Warm and friendly", sample: "Grab a jacket, it's turning wet later." },
  { id: "witty", label: "Witty", blurb: "Dry and playful", sample: "The sky has scheduled a 4pm meeting. Bring an umbrella." },
  { id: "executive", label: "Executive", blurb: "Bottom line first", sample: "Weather — rain 16:00–19:00. Schedule — 2 conflicts." },
];

export const SUGGESTED_INTERESTS = ["AI", "Markets", "Climate", "Startups", "Football", "Space", "Health", "Design", "Cricket", "Politics"];

const DEFAULT_PROFILE: Profile = {
  name: "",
  location: "San Francisco, CA",
  interests: ["AI", "Markets", "Climate"],
  feeds: [],
  events: [],
  tone: "professional",
};

function readStored(): Partial<Profile> | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadProfile(): Profile | null {
  const stored = readStored();
  const profile = { ...DEFAULT_PROFILE, ...stored };
  return stored && profile.name.trim() ? profile : null;
}

export function profileDraft(): Profile {
  return { ...DEFAULT_PROFILE, ...readStored() };
}

export function saveProfile(p: Profile) {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
  }
}

export function clearProfile() {
  try {
    localStorage.removeItem(KEY);
  } catch {
  }
}

export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?"
  );
}

export function greeting(d = new Date()): string {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function toRequest(p: Profile, overrides: Partial<Profile> = {}): BriefRequest {
  const pr = { ...p, ...overrides };
  return {
    name: pr.name.trim() || undefined,
    location: pr.location.trim(),
    interests: pr.interests,
    feeds: pr.feeds,
    events: pr.events.filter((ev) => ev.title.trim() && /^\d{1,2}:\d{2}$/.test(ev.start)),
    tone: pr.tone,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  };
}
