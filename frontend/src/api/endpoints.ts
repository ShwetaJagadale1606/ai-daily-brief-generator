import { BASE, errorFrom } from "./client";
import type { Health } from "./types";

export async function getHealth(): Promise<Health | null> {
  try {
    const res = await fetch(BASE + "/api/health");
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export interface Place {
  label: string;
  latitude: number;
  longitude: number;
  timezone: string;
}

export async function geocode(q: string, signal?: AbortSignal): Promise<Place[]> {
  const res = await fetch(`${BASE}/api/geocode?q=${encodeURIComponent(q)}`, { signal });
  return res.ok ? res.json() : [];
}

export async function speak(text: string, tone: string): Promise<Blob> {
  const res = await fetch(BASE + "/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, tone }),
  });
  if (!res.ok) throw await errorFrom(res);
  return res.blob();
}

export interface StorySummary {
  summary: string;
  why: string;
  basis: "article" | "headline";
}

export async function summarizeStory(story: { url: string; title: string; source: string; teaser: string | null }, interests: string[]): Promise<StorySummary> {
  const res = await fetch(BASE + "/api/news/summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...story, interests }),
  });
  if (!res.ok) throw await errorFrom(res);
  return res.json();
}
