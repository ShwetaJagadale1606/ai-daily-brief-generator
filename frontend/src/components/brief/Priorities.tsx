import type { CalendarDay, NewsItem, Priority, Ranking, WeatherReport } from "../../api/types";
import { to12h } from "../../lib/format";
import { Icon } from "../ui/Icon";

const PRIORITY: Record<Priority, { label: string; className: string }> = {
  breaking: { label: "Breaking", className: "bg-red text-on-red" },
  high: { label: "High", className: "bg-white text-ink" },
  normal: { label: "Normal", className: "bg-white/12 text-white/85" },
  low: { label: "Low", className: "bg-white/8 text-white/65" },
};

interface Props {
  ranking: Ranking;
  news: NewsItem[];
  weather: WeatherReport | null;
  calendar: CalendarDay | null;
}

function describe(id: string, { news, weather, calendar }: Props): { kind: string; label: string } {
  if (id === "w") return { kind: "Weather", label: weather ? `${weather.condition}, ${Math.round(weather.temp)}° in ${weather.location.split(",")[0]}` : "Today's weather" };
  const event = calendar?.events.find((e) => e.id === id);
  if (event) return { kind: "Calendar", label: `${to12h(event.start)} · ${event.title}` };
  return { kind: "News", label: news.find((n) => n.id === id)?.title ?? "A story" };
}

export function Priorities(props: Props) {
  const { ranking } = props;
  const used = ranking.items.filter((item) => item.include);
  const lead = describe(ranking.lead, props);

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
          <p className="mt-0.5 text-xs text-white/65">
            Ranked by AI: breaking news and time-sensitive items come before everything else
          </p>
        </div>
      </header>

      <div className="mt-5 rounded-xl bg-white/10 px-4 py-3 ring-1 ring-white/10 backdrop-blur-sm">
        <p className="text-xs font-medium text-white/65">Leads with · {lead.kind}</p>
        <p className="mt-0.5 text-sm font-semibold">{lead.label}</p>
        <p className="mt-1 text-sm text-white/80">{ranking.lead_reason}</p>
      </div>

      <ol className="mt-2 divide-y divide-white/10">
        {used.map((item) => {
          const { kind, label } = describe(item.id, props);
          const pr = PRIORITY[item.priority];
          return (
            <li key={item.id} className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-3 py-3">
              <div className="flex flex-col items-start gap-1">
                <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${pr.className}`}>{pr.label}</span>
                <span className="text-xs text-white/55">{kind}</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium leading-snug">{label}</p>
                <p className="mt-0.5 text-xs leading-snug text-white/70">{item.reason}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-1 border-t border-white/10 pt-3 text-xs leading-relaxed text-white/60">
        {used.length} of {ranking.items.length} items made the brief.
      </p>
    </section>
  );
}
