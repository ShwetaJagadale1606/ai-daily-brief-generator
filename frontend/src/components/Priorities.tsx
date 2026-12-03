import type { Level, Priority } from "../api";
import { Icon } from "./ui";

const LEVEL: Record<Level, { label: string; className: string }> = {
  breaking: { label: "Breaking", className: "bg-red text-on-red" },
  high: { label: "High", className: "bg-white text-ink" },
  normal: { label: "Normal", className: "bg-white/12 text-white/85" },
  low: { label: "Low", className: "bg-white/8 text-white/65" },
};

const kindOf = (id: string) => (id === "w" ? "Weather" : id.startsWith("h") ? "Holiday" : "News");

export function Priorities({ priorities }: { priorities: Priority[] }) {
  const [lead, ...rest] = priorities;
  if (!lead) return null;

  return (
    <section aria-labelledby="priorities-title" className="grain relative isolate overflow-hidden rounded-2xl bg-[oklch(0.17_0.02_285)] p-5 text-white shadow-soft sm:p-6">
      <div className="pointer-events-none absolute -bottom-[55%] left-1/2 -z-10 h-[110%] w-[130%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.62_0.2_330/0.55),oklch(0.52_0.19_290/0.35)_45%,transparent)] blur-2xl" />

      <header className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-white/15">
          <Icon name="spark" className="size-5" />
        </span>
        <div>
          <h2 id="priorities-title" className="text-base font-semibold leading-tight">
            What matters today
          </h2>
          <p className="mt-0.5 text-xs text-white/65">Ranked by the agent: breaking news and anything that changes your plans come first</p>
        </div>
      </header>

      <div className="mt-5 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/10 backdrop-blur-sm">
        <p className="text-xs font-medium text-white/65">
          Leads with · {kindOf(lead.id)} · {LEVEL[lead.level].label}
        </p>
        <p className="mt-0.5 text-sm font-semibold">{lead.title}</p>
        <p className="mt-1 text-sm text-white/80">{lead.reason}</p>
      </div>

      <ol className="mt-2 divide-y divide-white/10">
        {rest.map((item) => (
          <li key={item.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 py-3">
            <div className="flex flex-col items-start gap-1">
              <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${LEVEL[item.level].className}`}>{LEVEL[item.level].label}</span>
              <span className="text-xs text-white/55">{kindOf(item.id)}</span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium leading-snug">{item.title}</p>
              <p className="mt-0.5 text-xs leading-snug text-white/70">{item.reason}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
