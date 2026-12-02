import type { CalendarEventIn, EventKind } from "../../../api/types";
import { Button, IconButton } from "../../ui/Button";
import { fieldClass } from "./fieldStyles";

export function EventList({ events, onChange }: { events: CalendarEventIn[]; onChange: (ev: CalendarEventIn[]) => void }) {
  const patch = (i: number, p: Partial<CalendarEventIn>) => onChange(events.map((e, k) => (k === i ? { ...e, ...p } : e)));
  return (
    <div className="space-y-3">
      {events.map((e, i) => (
        <div key={e.id ?? i} className="rounded-tile border border-rule p-3">
          <div className="flex gap-2">
            <input className={`${fieldClass} flex-1`} value={e.title} placeholder="Event title" aria-label="Event title" onChange={(ev) => patch(i, { title: ev.target.value })} />
            <IconButton icon="x" label="Remove event" onClick={() => onChange(events.filter((_, k) => k !== i))} />
          </div>
          <div className="mt-2 grid grid-cols-[1fr_1fr_1.2fr] gap-2">
            <input type="time" className={fieldClass} value={e.start} aria-label="Starts" onChange={(ev) => patch(i, { start: ev.target.value })} />
            <input type="time" className={fieldClass} value={e.end ?? ""} aria-label="Ends" onChange={(ev) => patch(i, { end: ev.target.value || undefined })} />
            <select className={fieldClass} value={e.kind} aria-label="Kind" onChange={(ev) => patch(i, { kind: ev.target.value as EventKind })}>
              <option value="meeting">Meeting</option>
              <option value="personal">Personal</option>
              <option value="deadline">Deadline</option>
              <option value="travel">Travel</option>
            </select>
          </div>
          <input className={`${fieldClass} mt-2`} value={e.location ?? ""} placeholder="Where (optional)" aria-label="Location" onChange={(ev) => patch(i, { location: ev.target.value || undefined })} />
        </div>
      ))}
      <Button
        variant="outline"
        icon="plus"
        disabled={events.length >= 12}
        onClick={() => onChange([...events, { id: crypto.randomUUID().slice(0, 8), title: "", start: "12:00", end: "12:30", kind: "meeting" }])}
      >
        Add event
      </Button>
    </div>
  );
}
