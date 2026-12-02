export type Tone = "professional" | "casual" | "witty" | "executive";
export type Priority = "breaking" | "high" | "normal" | "low";
export type EventKind = "meeting" | "personal" | "deadline" | "travel";

export interface CalendarEventIn {
  id?: string;
  title: string;
  start: string;
  end?: string;
  location?: string;
  kind: EventKind;
}

export interface BriefRequest {
  name?: string;
  location: string;
  interests: string[];
  feeds: string[];
  events: CalendarEventIn[];
  tone: Tone;
  timezone: string;
}

export interface WeatherHour {
  time: string;
  temp: number;
  precip_prob: number;
  code: number;
  label: string;
}

export interface WeatherReport {
  location: string;
  timezone: string;
  temp: number;
  feels_like: number;
  high: number;
  low: number;
  condition: string;
  code: number;
  wind: number;
  precip_prob_max: number;
  uv_max: number;
  sunrise: string;
  sunset: string;
  hourly: WeatherHour[];
  alerts: string[];
  rain_windows: [string, string, number][];
  aqi: number | null;
  aqi_label: string | null;
}

export interface NewsItem {
  id: string;
  title: string;
  source: string;
  url: string;
  topic: string;
  summary: string | null;
  image: string | null;
  age_hours: number | null;
  coverage: number;
  signals: string[];
  prescore: number;
}

export interface ScheduledEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  location: string | null;
  kind: EventKind;
  flags: string[];
  notes: string[];
}

export interface CalendarDay {
  date: string;
  simulated: boolean;
  events: ScheduledEvent[];
}

export interface RankedItem {
  id: string;
  priority: Priority;
  include: boolean;
  reason: string;
}

export interface Ranking {
  lead: string;
  lead_reason: string;
  items: RankedItem[];
}

export interface BriefResult {
  brief_id: string;
  headline: string;
  body: string;
  word_count: number;
  tone: Tone;
  generated_at: string;
}

export interface BriefSnapshot {
  request: BriefRequest;
  weather: WeatherReport;
  news: NewsItem[];
  calendar: CalendarDay;
  ranking: Ranking;
  brief: BriefResult;
}

export type StepName = "gather" | "rank" | "write";
export type StepStatus = "idle" | "running" | "done" | "error";

export interface StepState {
  status: StepStatus;
  ms?: number;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface Health {
  status: string;
  llm: boolean;
  voice: boolean;
}
