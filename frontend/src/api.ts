export type Tone = "professional" | "casual" | "witty" | "executive";
export type Level = "breaking" | "high" | "normal" | "low";

export interface Profile {
  name: string;
  location: string;
  interests: string[];
  feeds: string[];
  tone: Tone;
}

export interface Hour {
  time: string;
  temp: number;
  rain: number;
  code: number;
}

export interface Weather {
  location: string;
  temp: number;
  feels_like: number;
  high: number;
  low: number;
  condition: string;
  code: number;
  wind: number;
  rain_chance: number;
  uv_max: number;
  aqi: number | null;
  sunrise: string;
  sunset: string;
  hourly: Hour[];
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  topic: string;
  teaser: string | null;
  image: string | null;
  age_hours: number | null;
  outlets: number;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  kind: string;
  days_away: number;
  image: string | null;
}

export interface Priority {
  id: string;
  title: string;
  level: Level;
  reason: string;
}

export interface Brief {
  headline: string;
  body: string;
  priorities: Priority[];
}

export interface StorySummary {
  summary: string;
  why: string;
}

export interface Health {
  llm: boolean;
  voice: boolean;
}

export interface Place {
  label: string;
  latitude: number;
  longitude: number;
}

export interface AgentRequest {
  session_id: string;
  profile: Profile;
  question?: string;
}

async function failure(res: Response): Promise<Error> {
  const body = await res.json().catch(() => null);
  return new Error(typeof body?.detail === "string" ? body.detail : `The request failed (${res.status}).`);
}

async function post(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
  const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }).catch((err: Error) => {
    if (err.name === "AbortError") throw err;
    throw new Error("Can't reach the Daybreak API. Is the backend running on port 8000?");
  });
  if (!res.ok) throw await failure(res);
  return res;
}

export async function streamAgent(path: "/api/brief" | "/api/ask", request: AgentRequest, onEvent: (event: string, data: any) => void, signal?: AbortSignal) {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const res = await post(path, { ...request, profile: { ...request.profile, timezone } }, signal);
  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    let end: number;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const [eventLine, dataLine] = buffer.slice(0, end).split("\n");
      buffer = buffer.slice(end + 2);
      onEvent(eventLine.slice("event: ".length), JSON.parse(dataLine.slice("data: ".length)));
    }
  }
}

export const getHealth = (): Promise<Health | null> =>
  fetch("/api/health")
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

export const geocode = (q: string, signal: AbortSignal): Promise<Place[]> =>
  fetch(`/api/geocode?q=${encodeURIComponent(q)}`, { signal }).then((res) => (res.ok ? res.json() : []));

export async function summarize(story: NewsItem, interests: string[]): Promise<StorySummary> {
  const res = await post("/api/summary", { url: story.url, title: story.title, source: story.source, teaser: story.teaser, interests });
  return res.json();
}

export async function speak(text: string, tone: Tone): Promise<Blob> {
  const res = await post("/api/tts", { text, tone });
  return res.blob();
}
