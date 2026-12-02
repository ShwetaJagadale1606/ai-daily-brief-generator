export function DateBadge({ date = new Date() }: { date?: Date }) {
  const month = date.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
  const weekday = date.toLocaleDateString(undefined, { weekday: "short" });
  return (
    <div className="w-16 shrink-0 overflow-hidden rounded-2xl bg-paper-2 text-center shadow-soft ring-1 ring-rule" aria-hidden>
      <p className="bg-ink py-1 text-xs font-semibold tracking-[0.08em] text-on-ink">{month}</p>
      <p className="pt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em]">{date.getDate()}</p>
      <p className="pb-2 pt-0.5 text-xs text-ink-3">{weekday}</p>
    </div>
  );
}
