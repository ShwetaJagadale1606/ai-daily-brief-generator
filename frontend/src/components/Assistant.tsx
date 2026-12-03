import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Turn } from "../hooks";
import { Icon } from "./ui";

const SUGGESTIONS = ["What's the top news today?", "Do I need an umbrella?", "When is the next holiday?", "What should I know first?"];

const TOOL_LABELS: Record<string, string> = {
  get_weather: "Checked the weather",
  get_news: "Searched the news",
  get_holidays: "Checked the holiday calendar",
};

function Orb({ size, busy = false }: { size: string; busy?: boolean }) {
  return (
    <div className={`relative shrink-0 ${size}`} aria-hidden>
      <div className="absolute -inset-[35%] rounded-full bg-[radial-gradient(closest-side,oklch(0.86_0.09_40/0.55),transparent)] blur-xl" />
      <div
        data-busy={busy || undefined}
        className="orb-drift absolute inset-0 rounded-full blur-[6px]"
        style={{
          background: [
            "radial-gradient(circle at 34% 42%, oklch(0.63 0.22 25) 0%, transparent 46%)",
            "radial-gradient(circle at 66% 36%, oklch(0.84 0.16 75) 0%, transparent 48%)",
            "radial-gradient(circle at 52% 68%, oklch(0.72 0.19 45) 0%, transparent 55%)",
            "radial-gradient(circle at 50% 50%, oklch(0.92 0.06 40) 0%, oklch(0.95 0.03 30) 70%, transparent 72%)",
          ].join(", "),
        }}
      />
      <div className="absolute left-[30%] top-[20%] h-[22%] w-[30%] rounded-full bg-white/50 blur-md" />
    </div>
  );
}

function Composer({ enabled, busy, onSend }: { enabled: boolean; busy: boolean; onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const send = () => {
    if (!text.trim() || busy || !enabled) return;
    onSend(text.trim());
    setText("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-[1.75rem] bg-[linear-gradient(100deg,oklch(0.82_0.1_45),oklch(0.93_0.03_20)_45%,oklch(0.74_0.13_265))] p-[1.5px] shadow-[0_18px_50px_-18px_oklch(0.55_0.15_265/0.55),0_8px_24px_-12px_oklch(0.7_0.12_45/0.45)]"
    >
      <div className="flex items-end gap-3 rounded-[calc(1.75rem-1.5px)] bg-paper-2/90 py-3 pl-6 pr-3 backdrop-blur-xl">
        <label htmlFor="ask-input" className="sr-only">
          Ask your assistant
        </label>
        <textarea
          id="ask-input"
          ref={box}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          disabled={!enabled}
          placeholder={enabled ? "Ask anything about today…" : "Your brief needs to finish first"}
          className="block min-h-[2.5rem] flex-1 resize-none bg-transparent py-1.5 text-lg leading-relaxed placeholder:text-ink-3 focus:outline-none disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={!enabled || busy || !text.trim()}
          aria-label="Send"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-ink transition-[transform,opacity] hover:bg-ink-2 active:scale-95 disabled:opacity-35"
        >
          <Icon name="arrow-up" className="size-5" />
        </button>
      </div>
    </form>
  );
}

export function Assistant({ name, turns, ask, busy, enabled }: { name: string; turns: Turn[]; ask: (q: string) => void; busy: boolean; enabled: boolean }) {
  const end = useRef<HTMLDivElement>(null);
  const empty = turns.length === 0;

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [turns]);

  return (
    <section id="ask" aria-labelledby="ask-title" className="relative isolate scroll-mt-16 overflow-hidden px-4 pb-24 pt-20 sm:px-6">
      <div className="pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,transparent,black_35%,black)]" aria-hidden>
        <div className="absolute left-[-6%] top-[18%] h-[70%] w-[48%] rounded-full bg-[oklch(0.86_0.09_45/0.55)] blur-[110px]" />
        <div className="absolute right-[-6%] top-[30%] h-[70%] w-[48%] rounded-full bg-[oklch(0.8_0.1_265/0.45)] blur-[110px]" />
        <div className="absolute left-1/2 top-[8%] h-[45%] w-[34%] -translate-x-1/2 rounded-full bg-[oklch(0.9_0.05_340/0.4)] blur-[100px]" />
      </div>

      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col items-center text-center">
          <Orb size={empty ? "size-28" : "size-16"} busy={busy} />
          <h2 id="ask-title" className="mt-7 text-2xl font-semibold tracking-[-0.025em] sm:text-3xl">
            {empty ? `Hi ${name}, ask your assistant` : "Your assistant"}
          </h2>
          {empty && (
            <p className="mt-2 max-w-xl text-base leading-relaxed text-ink-2">
              It's the same agent that wrote your brief, and it remembers this session: the brief, what it checked and what you ask. It can search the news when it needs to.
            </p>
          )}
        </div>

        {!empty && (
          <div className="mx-auto mt-10 max-w-5xl space-y-6" aria-live="polite">
            {turns.map((t) => (
              <div key={t.id} className="space-y-3">
                <p className="ml-auto w-fit max-w-[75%] rounded-3xl rounded-br-lg bg-ink px-5 py-3 text-sm leading-relaxed text-on-ink shadow-soft">{t.question}</p>
                <div className="flex max-w-full items-start gap-2.5 sm:max-w-[85%] sm:gap-3">
                  <Orb size="size-8" busy={t.status === "thinking"} />
                  <div className="min-w-0 rounded-3xl rounded-tl-lg bg-paper-2/80 px-5 py-4 shadow-soft ring-1 ring-white/60 backdrop-blur-md">
                    {t.calls.length > 0 && (
                      <ul className="mb-2 flex flex-wrap gap-x-3 gap-y-1" aria-label="What the assistant checked">
                        {t.calls.map((c) => (
                          <li key={c.id} className="inline-flex items-center gap-1 text-xs font-medium text-ink-3">
                            {c.status === "done" ? <Icon name="check" className="size-3.5" strokeWidth={2.2} /> : <span className="size-1.5 animate-pulse rounded-full bg-red" />}
                            {TOOL_LABELS[c.name] ?? c.name}
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className={`text-[0.95rem] leading-relaxed ${t.status === "error" ? "text-red-ink" : t.answer ? "text-ink" : "text-ink-3"}`}>
                      {t.answer || (t.calls.length ? "Putting it together…" : "Thinking…")}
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
