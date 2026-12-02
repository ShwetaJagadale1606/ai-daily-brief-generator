import { useCallback, useReducer, useRef } from "react";
import { postSSE, RequestError } from "../api/client";
import type {
  ApiError,
  BriefRequest,
  BriefResult,
  BriefSnapshot,
  CalendarDay,
  NewsItem,
  StepName,
  StepState,
  Ranking,
  WeatherReport,
} from "../api/types";

export const STEPS: StepName[] = ["gather", "rank", "write"];

export interface BriefState {
  status: "idle" | "running" | "done" | "error";
  steps: Record<StepName, StepState>;
  weather: WeatherReport | null;
  news: NewsItem[];
  calendar: CalendarDay | null;
  ranking: Ranking | null;
  draft: string;
  result: BriefResult | null;
  snapshot: BriefSnapshot | null;
  error: ApiError | null;
}

const idleSteps = () => Object.fromEntries(STEPS.map((n) => [n, { status: "idle" }])) as Record<StepName, StepState>;

const initial: BriefState = {
  status: "idle",
  steps: idleSteps(),
  weather: null,
  news: [],
  calendar: null,
  ranking: null,
  draft: "",
  result: null,
  snapshot: null,
  error: null,
};

type Action = { type: "begin" } | { type: "event"; event: string; data: any } | { type: "fail"; error: ApiError };

function reducer(state: BriefState, action: Action): BriefState {
  if (action.type === "begin") {
    return { ...state, status: "running", steps: idleSteps(), draft: "", error: null };
  }
  if (action.type === "fail") return { ...state, status: "error", error: action.error };

  const { event, data } = action;
  switch (event) {
    case "step":
      return data.node in state.steps ? { ...state, steps: { ...state.steps, [data.node]: data } } : state;
    case "weather":
      return { ...state, weather: data };
    case "news":
      return { ...state, news: data, ranking: null };
    case "calendar":
      return { ...state, calendar: data };
    case "ranking":
      return { ...state, ranking: data };
    case "token":
      return { ...state, draft: state.draft + data.text };
    case "brief":
      return { ...state, result: data };
    case "done":
      return { ...state, status: "done", snapshot: data.snapshot };
    case "error":
      return { ...state, status: "error", error: data };
    default:
      return state;
  }
}

export function useBriefStream() {
  const [state, dispatch] = useReducer(reducer, initial);
  const abort = useRef<AbortController | null>(null);

  const generate = useCallback(async (req: BriefRequest) => {
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    dispatch({ type: "begin" });
    try {
      await postSSE("/api/brief/stream", req, (event, data) => dispatch({ type: "event", event, data }), ctrl.signal);
    } catch (err) {
      if ((err as Error).name === "AbortError") return;
      const e = err instanceof RequestError ? { code: err.code, message: err.message } : { code: "unknown", message: String(err) };
      dispatch({ type: "fail", error: e });
    }
  }, []);

  return { state, generate };
}
