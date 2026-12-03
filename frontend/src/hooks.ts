import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { speak, streamAgent, type Brief, type Holiday, type NewsItem, type Profile, type Tone, type Weather } from "./api";

export interface ToolCall {
  id: string;
  name: string;
  status: "running" | "done";
  started: number;
  ended?: number;
}

export interface BriefState {
  status: "idle" | "running" | "done" | "error";
  session: string;
  started: number;
  took: number;
  calls: ToolCall[];
  weather: Weather | null;
  news: NewsItem[];
  holidays: Holiday[] | null;
  brief: Brief | null;
  error: string | null;
}

const initial: BriefState = { status: "idle", session: "", started: 0, took: 0, calls: [], weather: null, news: [], holidays: null, brief: null, error: null };

type Action = { type: "begin"; session: string } | { type: "event"; event: string; data: any } | { type: "end" } | { type: "fail"; message: string };

function track(calls: ToolCall[], { id, name, status }: { id: string; name: string; status: ToolCall["status"] }): ToolCall[] {
  const now = Date.now();
  if (status === "done") return calls.map((c) => (c.id === id ? { ...c, status, ended: now } : c));
  const lastEnded = Math.max(0, ...calls.map((c) => c.ended ?? 0));
  return [...calls, { id, name, status, started: name === "Brief" && lastEnded ? lastEnded : now }];
}

function reducer(state: BriefState, action: Action): BriefState {
  switch (action.type) {
    case "begin":
      return { ...state, status: "running", session: action.session, started: Date.now(), calls: [], brief: null, error: null };
    case "end":
      return state.status === "running" ? { ...state, status: "error", error: "The agent stopped before it finished the brief." } : state;
    case "fail":
      return { ...state, status: "error", error: action.message };
  }
  const { event, data } = action;
  if (event === "tool") return { ...state, calls: track(state.calls, data) };
  if (event === "get_weather") return { ...state, weather: data };
  if (event === "get_news") return { ...state, news: data };
  if (event === "get_holidays") return { ...state, holidays: data };
  if (event === "brief") return { ...state, status: "done", brief: data, took: Date.now() - state.started };
  if (event === "error") return { ...state, status: "error", error: data.message };
  return state;
}

export function useBrief() {
  const [state, dispatch] = useReducer(reducer, initial);
  const abort = useRef<AbortController | null>(null);

  const generate = useCallback(async (profile: Profile) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    const session = crypto.randomUUID();
    dispatch({ type: "begin", session });
    try {
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      await streamAgent("/api/brief", { session_id: session, profile: { ...profile, timezone } }, (event, data) => dispatch({ type: "event", event, data }), ctrl.signal);
      dispatch({ type: "end" });
    } catch (err) {
      if ((err as Error).name !== "AbortError") dispatch({ type: "fail", message: (err as Error).message });
    }
  }, []);

  return { state, generate };
}

export interface Turn {
  id: string;
  question: string;
  answer: string;
  calls: { id: string; name: string; status: "running" | "done" }[];
  status: "thinking" | "done" | "error";
}

export function useAssistant(session: string | null) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const busy = turns.some((t) => t.status === "thinking");

  useEffect(() => setTurns([]), [session]);

  const ask = useCallback(
    async (question: string) => {
      if (!session || !question.trim()) return;
      const id = crypto.randomUUID();
      const patch = (fn: (t: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === id ? fn(t) : t)));
      setTurns((all) => [...all, { id, question: question.trim(), answer: "", calls: [], status: "thinking" }]);
      try {
        await streamAgent("/api/ask", { session_id: session, question }, (event, data) => {
          if (event === "tool")
            patch((t) => ({
              ...t,
              calls: t.calls.some((c) => c.id === data.id) ? t.calls.map((c) => (c.id === data.id ? { ...c, status: data.status } : c)) : [...t.calls, data],
            }));
          if (event === "answer") patch((t) => ({ ...t, answer: data.text, status: "done" }));
          if (event === "error") patch((t) => ({ ...t, answer: data.message, status: "error" }));
        });
      } catch (err) {
        patch((t) => ({ ...t, answer: (err as Error).message, status: "error" }));
      }
    },
    [session],
  );

  return { turns, ask, busy };
}

async function waveform(blob: Blob, bars = 90): Promise<number[]> {
  const data = (await new AudioContext().decodeAudioData(await blob.arrayBuffer())).getChannelData(0);
  const step = Math.floor(data.length / bars);
  const rms = Array.from({ length: bars }, (_, b) => {
    let sum = 0;
    for (let k = b * step; k < (b + 1) * step; k += 32) sum += data[k] * data[k];
    return Math.sqrt(sum / (step / 32));
  });
  const top = Math.max(...rms, 1e-6);
  return rms.map((p) => Math.max(0.1, p / top));
}

export function useSpeech(text: string, tone: Tone) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const version = useRef(0);
  const [status, setStatus] = useState<"idle" | "loading" | "playing" | "paused" | "error">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(text.length / 15);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    version.current++;
    setStatus("idle");
    setElapsed(0);
    setDuration(text.length / 15);
    setPeaks([]);
    setError(null);
    return () => {
      audio.current?.pause();
      audio.current = null;
    };
  }, [text, tone]);

  const toggle = useCallback(async () => {
    if (status === "loading") return;
    if (status === "playing") {
      audio.current?.pause();
      return setStatus("paused");
    }
    const v = version.current;
    try {
      if (!audio.current) {
        setStatus("loading");
        const blob = await speak(text, tone);
        if (v !== version.current) return;
        const el = new Audio(URL.createObjectURL(blob));
        el.ontimeupdate = () => setElapsed(el.currentTime);
        el.onloadedmetadata = () => setDuration(el.duration);
        el.onended = () => {
          setStatus("idle");
          setElapsed(0);
        };
        audio.current = el;
        waveform(blob).then((p) => v === version.current && setPeaks(p));
      }
      await audio.current.play();
      setStatus("playing");
    } catch (err) {
      setStatus("error");
      setError((err as Error).message);
    }
  }, [status, text, tone]);

  const seek = (fraction: number) => {
    if (!audio.current || !duration) return;
    audio.current.currentTime = Math.max(0, Math.min(1, fraction)) * duration;
    setElapsed(audio.current.currentTime);
  };

  return { status, elapsed, duration, peaks, error, ready: !!audio.current, toggle, seek };
}

export type Speech = ReturnType<typeof useSpeech>;
