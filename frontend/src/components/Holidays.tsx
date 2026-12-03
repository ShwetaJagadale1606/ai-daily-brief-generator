import type { Holiday } from "../api";

const when = (days: number) => (days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`);
const dayOf = (iso: string) => new Date(`${iso}T00:00`);

function Featured({ holiday }: { holiday: Holiday }) {
  const date = dayOf(holiday.date).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const photo = !!holiday.image;
  return (
    <article className={`rise relative isolate mt-4 overflow-hidden rounded-[1.5rem] ${photo ? "bg-umber text-cream" : "sunrise text-umber"}`}>
      {photo ? (
        <img src={holiday.image!} alt="" referrerPolicy="no-referrer" className="aspect-[16/10] w-full object-cover" />
      ) : (
        <div className="aspect-[16/10] w-full p-4 text-right text-5xl font-semibold tracking-[-0.04em] text-umber/20" aria-hidden>
          {dayOf(holiday.date).getDate()}
        </div>
      )}
      {photo && <div className="absolute inset-0 bg-linear-to-t from-[oklch(0.2_0.04_55/0.94)] via-[oklch(0.2_0.04_55/0.3)] via-55% to-transparent" />}
      <div className="absolute inset-x-0 bottom-0 p-4">
        <span className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-semibold ${photo ? "bg-cream text-umber" : "bg-umber text-cream"}`}>{when(holiday.days_away)}</span>
        <h3 className="mt-2 text-xl font-semibold leading-tight tracking-[-0.02em]">{holiday.name}</h3>
        <p className={`mt-0.5 text-sm ${photo ? "text-cream/85" : "text-umber-3"}`}>
          {date} · {holiday.kind}
        </p>
      </div>
    </article>
  );
}

function Row({ holiday, index }: { holiday: Holiday; index: number }) {
  const date = dayOf(holiday.date);
  return (
    <li className="rise flex items-center gap-3" style={{ animationDelay: `${index * 40}ms` }}>
      <div className="w-12 shrink-0 overflow-hidden rounded-xl bg-white/70 text-center ring-1 ring-cream-edge" aria-hidden>
        <p className="bg-umber py-0.5 text-xs font-semibold tracking-[0.06em] text-cream">{date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</p>
        <p className="py-1 text-lg font-semibold leading-none text-umber">{date.getDate()}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-medium leading-snug text-umber">{holiday.name}</p>
        <p className="text-sm text-umber-2">
          {holiday.kind} · {when(holiday.days_away).toLowerCase()}
        </p>
      </div>
      {holiday.image && <img src={holiday.image} alt="" referrerPolicy="no-referrer" className="size-11 shrink-0 rounded-full object-cover ring-2 ring-white" />}
    </li>
  );
}

export function Holidays({ days, pending }: { days: Holiday[] | null; pending: boolean }) {
  const [next, ...later] = days ?? [];
  return (
    <section aria-labelledby="holidays-title" className="overflow-hidden rounded-[2rem] bg-cream shadow-widget">
      <div className="sunrise flex items-start justify-between gap-3 px-6 pb-12 pt-5">
        <div>
          <p className="text-base font-semibold leading-tight text-umber">Holidays and festivals</p>
          <p className="mt-0.5 text-sm font-medium text-umber-3">India</p>
        </div>
        {next && (
          <span className="rounded-full bg-white/45 px-3.5 py-1.5 text-sm font-medium text-umber ring-1 ring-white/55 backdrop-blur-sm">
            {next.days_away === 0 ? "Today" : `Next in ${next.days_away} days`}
          </span>
        )}
      </div>

      <div className="relative -mt-8 rounded-[2rem] bg-cream px-6 pb-6 pt-6">
        <h2 id="holidays-title" className="text-xl font-semibold tracking-[-0.03em] text-umber">
          {next?.days_away === 0 ? "Today" : "Coming up"}
        </h2>

        {!days && !pending ? (
          <p className="mt-3 text-sm text-umber-2">The agent didn't check the holiday calendar for this brief.</p>
        ) : !days ? (
          <div className="mt-4 space-y-3" aria-busy>
            <div className="aspect-[16/10] rounded-[1.5rem] bg-cream-edge/40" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-10 rounded-xl" />
            ))}
          </div>
        ) : !next ? (
          <p className="mt-3 text-sm text-umber-2">No holidays in the calendar ahead.</p>
        ) : (
          <>
            <Featured holiday={next} />
            <ol className="mt-5 space-y-3.5">
              {later.map((holiday, i) => (
                <Row key={holiday.id} holiday={holiday} index={i} />
              ))}
            </ol>
          </>
        )}
        <p className="mt-5 text-xs text-umber-2">Google's public Indian holiday calendar · photos from Wikipedia</p>
      </div>
    </section>
  );
}
