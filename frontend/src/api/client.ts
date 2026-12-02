import type { ApiError } from "./types";

export const BASE = import.meta.env.VITE_API_BASE ?? "";

export class RequestError extends Error {
  code: string;
  constructor({ code, message }: ApiError) {
    super(message);
    this.code = code;
  }
}

export async function errorFrom(res: Response): Promise<RequestError> {
  try {
    const body = await res.json();
    const detail = body?.detail;
    if (detail && typeof detail === "object") return new RequestError(detail);
    return new RequestError({ code: `http_${res.status}`, message: String(detail ?? res.statusText) });
  } catch {
    return new RequestError({ code: `http_${res.status}`, message: res.statusText || "Request failed" });
  }
}

export async function postSSE(
  path: string,
  body: unknown,
  onEvent: (event: string, data: any) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new RequestError({ code: "api_unreachable", message: "Can't reach the Daybreak API. Is the backend running on port 8000?" });
  }
  if (!res.ok || !res.body) throw await errorFrom(res);

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += value;
    let split: number;
    while ((split = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, split);
      buffer = buffer.slice(split + 2);
      let event = "message";
      const data: string[] = [];
      for (const line of raw.split("\n")) {
        if (line.startsWith("event:")) event = line.slice(6).trim();
        else if (line.startsWith("data:")) data.push(line.slice(5).trimStart());
      }
      if (data.length) onEvent(event, JSON.parse(data.join("\n")));
    }
  }
}
