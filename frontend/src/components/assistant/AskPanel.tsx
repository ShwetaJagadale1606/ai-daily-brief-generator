import { useEffect, useRef } from "react";
import { TOOL_LABELS, type Turn } from "../../hooks/useAssistant";
import { Icon } from "../ui/Icon";
import { AssistantOrb } from "./AssistantOrb";
import { Composer } from "./Composer";

const SUGGESTIONS = ["What's the top news today?", "Do I need an umbrella?", "What's my next meeting?", "Anything I should move today?"];

interface Props {
  name: string;
  turns: Turn[];
  ask: (q: string) => void;
  busy: boolean;
  enabled: boolean;
}

function AmbientLight() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_35%,black)]" aria-hidden>
      <div className="absolute left-[-6%] top-[18%] h-[70%] w-[48%] rounded-full bg-[oklch(0.86_0.09_45/0.55)] blur-[110px]" />
      <div className="absolute right-[-6%] top-[30%] h-[70%] w-[48%] rounded-full bg-[oklch(0.8_0.1_265/0.45)] blur-[110px]" />
      <div className="absolute left-1/2 top-[8%] h-[45%] w-[34%] -translate-x-1/2 rounded-full bg-[oklch(0.9_0.05_340/0.4)] blur-[100px]" />
    </div>
  );
}

export function AskPanel({ name, turns, ask, busy, enabled }: Props) {
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [turns]);

  const empty = turns.length === 0;

  return (
    <section id="ask" aria-labelledby="ask-title" className="relative isolate scroll-mt-16 overflow-hidden px-4 pb-24 pt-20 sm:px-6">
      <AmbientLight />

      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center">
          <AssistantOrb size={empty ? "size-28" : "size-16"} busy={busy} />
          <h2 id="ask-title" className="mt-7 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            {empty ? `Hi ${name}, ask your assistant` : "Your assistant"}
          </h2>
          {empty && (
            <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-2">
              It answers from today's brief, your weather and calendar, and searches live news when it needs to.
            </p>
          )}
        </div>

        {!empty && (
          <div className="mx-auto mt-10 max-w-5xl space-y-6" aria-live="polite">
            {turns.map((t) => (
              <div key={t.id} className="space-y-3">
                <p className="ml-auto w-fit max-w-[75%] rounded-3xl rounded-br-lg bg-ink px-5 py-3 text-sm leading-relaxed text-on-ink shadow-soft">{t.question}</p>
                <div className="flex max-w-full items-start gap-2.5 sm:max-w-[85%] sm:gap-3">
                  <AssistantOrb size="size-8" busy={t.status === "thinking" || t.status === "streaming"} />
                  <div className="min-w-0 rounded-3xl rounded-tl-lg bg-paper-2/80 px-5 py-4 shadow-soft ring-1 ring-white/60 backdrop-blur-md">
                    {t.tools.length > 0 && (
                      <ul className="mb-2 flex flex-wrap gap-x-3 gap-y-1" aria-label="What the assistant checked">
                        {t.tools.map((c) => (
                          <li key={c.id} className="inline-flex items-center gap-1 text-xs font-medium text-ink-3">
                            {c.status === "done" ? <Icon name="check" className="size-3.5" strokeWidth={2.2} /> : <span className="size-1.5 animate-pulse rounded-full bg-red" />}
                            {TOOL_LABELS[c.name] ?? c.name}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="text-[0.95rem] leading-relaxed text-ink">
                      {t.status === "error" ? (
                        <span className="text-red-ink">{t.error}</span>
                      ) : t.answer ? (
                        <>
                          {t.answer}
                          {t.status === "streaming" && <span className="caret" aria-hidden />}
                        </>
                      ) : (
                        <span className="text-ink-3">{t.tools.length ? "Putting it together…" : "Thinking…"}</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            ))}
            <div ref={end} />
          </div>
        )}

        <div className="mx-auto mt-10 max-w-5xl">
          <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                disabled={!enabled || busy}
                onClick={() => ask(s)}
                className="h-10 shrink-0 rounded-full bg-paper-2/70 px-4 text-xs font-medium text-ink-2 shadow-[0_1px_2px_oklch(0.2_0.02_260/0.06)] ring-1 ring-white/70 backdrop-blur-md transition-colors hover:bg-ink hover:text-on-ink disabled:opacity-40"
              >
                {s}
              </button>
            ))}
          </div>
          <Composer enabled={enabled} busy={busy} onSend={ask} />
        </div>
      </div>
    </section>
  );
}
