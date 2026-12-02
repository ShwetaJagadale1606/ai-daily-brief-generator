import { useState, type FormEvent, type KeyboardEvent } from "react";
import type { CalendarDay, CalendarEventIn, ScheduledEvent } from "../../api/types";
import { to12h } from "../../lib/format";
import { Icon } from "../ui/Icon";
import { Tag } from "../ui/Tag";

const FLAG: Record<string, { label: string; tone: "solid" | "red" | "muted" }> = {
  now: { label: "Now", tone: "red" },
  conflict: { label: "Clashes", tone: "solid" },
  "weather-risk": { label: "Rain risk", tone: "red" },
  early: { label: "Early", tone: "muted" },
};

function Circle({ done, next }: { done: boolean; next: boolean }) {
  if (done)
    return (
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-umber text-cream" aria-label="Done">
        <Icon name="check" className="size-3.5" strokeWidth={3} />
      </span>
    );
  if (next)
    return (
      <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full ring-2 ring-inset ring-umber-3" aria-label="Up next">
        <span className="size-2 rounded-full bg-umber-3" />
      </span>
    );
  return <span className="mt-0.5 size-6 shrink-0 rounded-full ring-[1.5px] ring-inset ring-umber-2/55" aria-label="Coming up" />;
}

function Row({ event, index }: { event: ScheduledEvent; index: number }) {
  const done = event.flags.includes("done");
  const next = event.flags.includes("next");
  const flags = event.flags.filter((f) => FLAG[f]);
  const meta = [to12h(event.start), next ? "Up next" : null, event.kind === "deadline" ? "Deadline" : event.location].filter(Boolean).join(" · ");
  return (
    <li className="rise flex gap-3" style={{ animationDelay: `${index * 40}ms` }}>
      <Circle done={done} next={next} />
      <div className="min-w-0">
        <p className={`text-base leading-snug ${done ? "text-umber-2" : "font-medium text-umber"}`}>{event.title}</p>
        <p className="mt-0.5 text-sm text-umber-2">{meta}</p>
        {flags.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {flags.map((f) => (
              <Tag key={f} tone={FLAG[f].tone}>
                {FLAG[f].label}
              </Tag>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function nextHalfHour(): string {
  const d = new Date();
  const m = d.getHours() * 60 + d.getMinutes() + 30 - (d.getMinutes() % 30);
  return `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function NewEvent({ onAdd, onCancel }: { onAdd: (event: CalendarEventIn) => void; onCancel: () => void }) {
  const [title, setTitle] = useState("");
  const [start, setStart] = useState(nextHalfHour);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (title.trim()) onAdd({ id: crypto.randomUUID().slice(0, 8), title: title.trim(), start, kind: "meeting" });
  };
  const escape = (e: KeyboardEvent) => e.key === "Escape" && onCancel();

  return (
    <li className="rise">
      <form onSubmit={submit} onKeyDown={escape} className="flex gap-3">
        <span className="mt-1.5 size-6 shrink-0 rounded-full ring-[1.5px] ring-inset ring-umber-2/55" />
        <div className="min-w-0 flex-1">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="New event"
            aria-label="Event title"
            className="h-9 w-full border-b-2 border-cream-edge bg-transparent text-base font-medium text-umber outline-none transition-colors duration-150 placeholder:font-normal placeholder:text-umber-2 focus:border-umber-3"
          />
          <div className="mt-2.5 flex items-center gap-2">
            <input
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              required
              aria-label="Start time"
              className="h-10 rounded-full bg-white/70 px-3.5 text-sm font-medium text-umber ring-1 ring-cream-edge"
            />
            <button type="submit" disabled={!title.trim()} className="h-10 rounded-full bg-umber px-5 text-sm font-medium text-cream transition-opacity duration-150 disabled:opacity-40">
              Add
            </button>
          </div>
        </div>
      </form>
    </li>
  );
}

export function Schedule({ day, onAdd }: { day: CalendarDay | null; onAdd: (event: CalendarEventIn) => void }) {
  const [adding, setAdding] = useState(false);
  const next = day?.events.find((e) => e.flags.includes("next"));
  const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

  return (
    <section aria-labelledby="schedule-title" className="overflow-hidden rounded-[2rem] bg-cream shadow-widget">
      <div className="sunrise flex items-start justify-between gap-3 px-6 pb-12 pt-5">
        <div>
          <p className="text-base font-semibold leading-tight text-umber">{!day ? "Calendar" : day.simulated ? "Sample calendar" : "Your calendar"}</p>
          <p className="mt-0.5 text-sm font-medium tabular-nums text-umber-3">{now}</p>
        </div>
        {day && (
          <span className="rounded-full bg-white/45 px-3.5 py-1.5 text-sm font-medium text-umber ring-1 ring-white/55 backdrop-blur-sm">
            {next ? `Next ${to12h(next.start)}` : "All done"}
          </span>
        )}
      </div>

      <div className="relative -mt-8 rounded-[2rem] bg-cream px-6 pb-6 pt-6">
        <h2 id="schedule-title" className="text-xl font-semibold tracking-[-0.03em] text-umber">
          Today
        </h2>

        {!day ? (
          <ul className="mt-4 space-y-3" aria-busy>
            {[0, 1, 2].map((i) => (
              <li key={i} className="skeleton h-10 rounded-xl" />
            ))}
          </ul>
        ) : (
          <ol className="mt-4 space-y-3.5">
            {day.events.length === 0 && !adding && <li className="text-sm text-umber-2">Nothing on your calendar today.</li>}
            {day.events.map((event, i) => (
              <Row key={event.id} event={event} index={i} />
            ))}
            {adding && (
              <NewEvent
                onCancel={() => setAdding(false)}
                onAdd={(event) => {
                  setAdding(false);
                  onAdd(event);
                }}
              />
            )}
          </ol>
        )}

        {day && day.events.length < 12 && (
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            aria-expanded={adding}
            aria-label={adding ? "Cancel the new event" : "Add an event"}
            className="mt-4 ml-auto grid size-12 place-items-center rounded-full bg-cream text-umber shadow-[inset_0_-3px_8px_oklch(0.86_0.06_75/0.7),0_8px_18px_-10px_oklch(0.45_0.08_60/0.45)] ring-1 ring-cream-edge transition-colors duration-150 hover:bg-white"
          >
            <Icon name="plus" className={`size-5 transition-transform duration-200 ${adding ? "rotate-45" : ""}`} strokeWidth={1.8} />
          </button>
        )}
      </div>
    </section>
  );
}
