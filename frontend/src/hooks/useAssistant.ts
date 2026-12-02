import { useCallback, useEffect, useState } from "react";
import { postSSE, RequestError } from "../api/client";
import type { BriefSnapshot } from "../api/types";

export interface ToolCall {
  id: string;
  name: string;
  status: "running" | "done";
}

export interface Turn {
  id: string;
  question: string;
  answer: string;
  tools: ToolCall[];
  status: "thinking" | "streaming" | "done" | "error";
  error?: string;
}

export const TOOL_LABELS: Record<string, string> = {
  get_brief: "Read today's brief",
  get_weather: "Checked the weather",
  get_schedule: "Checked your calendar",
  search_news: "Searched live news",
};

export function useAssistant(snapshot: BriefSnapshot | null) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const busy = turns.some((t) => t.status === "thinking" || t.status === "streaming");

  useEffect(() => setTurns([]), [snapshot?.brief.brief_id]);

  const ask = useCallback(
    async (question: string) => {
      if (!snapshot || !question.trim()) return;
      const history = turns
        .filter((t) => t.status === "done")
        .flatMap((t) => [
          { role: "user", content: t.question },
          { role: "assistant", content: t.answer },
        ]);
      const id = crypto.randomUUID();
      const patch = (fn: (t: Turn) => Turn) => setTurns((all) => all.map((t) => (t.id === id ? fn(t) : t)));
      setTurns((all) => [...all, { id, question: question.trim(), answer: "", tools: [], status: "thinking" }]);
      try {
        await postSSE("/api/ask/stream", { question, snapshot, history: history.slice(-12) }, (event, data) => {
          if (event === "token") patch((t) => ({ ...t, status: "streaming", answer: t.answer + data.text }));
          else if (event === "tool")
            patch((t) => {
              const tools = t.tools.some((c) => c.id === data.id)
                ? t.tools.map((c) => (c.id === data.id ? { ...c, status: data.status } : c))
                : [...t.tools, { id: data.id, name: data.name, status: data.status }];
              return { ...t, tools, answer: data.status === "running" ? "" : t.answer };
            });
          else if (event === "answer") patch((t) => ({ ...t, answer: data.text || t.answer, status: "done" }));
          else if (event === "error") patch((t) => ({ ...t, status: "error", error: data.message }));
        });
      } catch (err) {
        const message = err instanceof RequestError ? err.message : "Something went wrong.";
        patch((t) => ({ ...t, status: "error", error: message }));
      }
    },
    [snapshot, turns],
  );

  return { turns, ask, busy };
}
