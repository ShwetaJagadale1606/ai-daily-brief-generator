import type { StepName, StepState } from "../../api/types";
import { STEPS } from "../../hooks/useBriefStream";
import { Icon } from "../ui/Icon";

const LABELS: Record<StepName, { label: string; hint: string }> = {
  gather: { label: "Gather", hint: "Weather and news fetched in parallel, and your day laid out" },
  rank: { label: "Rank", hint: "The AI decides what matters most today" },
  write: { label: "Write", hint: "The brief is written in your tone, word by word" },
};

const seconds = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(1)}s`);

function StatusIcon({ status }: { status: StepState["status"] }) {
  if (status === "running") return <span className="relative block size-2.5 rounded-full bg-red beacon" aria-label="in progress" />;
  if (status === "done") return <Icon name="check" className="size-4 text-ink" strokeWidth={2.4} aria-label="done" />;
  if (status === "error") return <Icon name="alert" className="size-4 text-red-ink" strokeWidth={2.6} aria-label="failed" />;
  return <span className="block size-2.5 rounded-full border-[1.5px] border-rule-strong" aria-label="waiting" />;
}

export function AgentPipeline({ steps }: { steps: Record<StepName, StepState> }) {
  const running = STEPS.some((s) => steps[s].status === "running");
  const done = STEPS.every((s) => steps[s].status === "done");
  const total = STEPS.reduce((sum, s) => sum + (steps[s].ms ?? 0), 0);
  return (
    <section aria-label="How your brief was made" className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-rule bg-paper-2 px-4 py-3 sm:px-5">
      <ol className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-2">
        {STEPS.map((name, i) => {
          const { status, ms } = steps[name];
          return (
            <li key={name} className="flex items-center gap-2" title={LABELS[name].hint}>
              {i > 0 && <Icon name="arrow-right" className="mr-3 hidden size-3.5 text-ink-3 sm:block" aria-hidden />}
              <span className="grid size-4 place-items-center">
                <StatusIcon status={status} />
              </span>
              <span className={`text-sm font-medium ${status === "idle" ? "text-ink-3" : "text-ink"}`}>{LABELS[name].label}</span>
              {ms != null && status === "done" && <span className="type-mono text-ink-3">{seconds(ms)}</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-ink-3" aria-live="polite">
        {running ? "Working on your brief…" : done ? `Ready in ${seconds(total)} · LangGraph on Groq` : "LangGraph on Groq"}
      </p>
    </section>
  );
}
