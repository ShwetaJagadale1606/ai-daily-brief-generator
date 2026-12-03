import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { geocode, type Place } from "../api";
import { Button, Icon, IconButton } from "./ui";

export const fieldClass =
  "h-11 w-full rounded-xl border border-[oklch(0.88_0.015_250)] bg-paper-2 px-4 text-base transition-[border-color,box-shadow] duration-150 placeholder:text-ink-3 hover:border-[oklch(0.75_0.05_255)] focus:border-[oklch(0.55_0.2_262)] focus:shadow-[0_0_0_4px_oklch(0.55_0.2_262/0.12)] focus:outline-none";

export function LocationField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [focused, setFocused] = useState(false);
  const listId = useId();
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || value.trim().length < 2) return setPlaces([]);
    const ctrl = new AbortController();
    const t = setTimeout(() => geocode(value.split(",")[0], ctrl.signal).then(setPlaces).catch(() => setPlaces([])), 220);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value]);

  return (
    <div className="relative">
      <Icon name="pin" className="pointer-events-none absolute left-4 top-3 size-5 text-ink-3" />
      <input
        className={`${fieldClass} pl-11`}
        value={value}
        aria-label="City"
        aria-autocomplete="list"
        aria-controls={listId}
        onFocus={() => setFocused(true)}
        onBlur={() => setTimeout(() => setFocused(false), 120)}
        onChange={(e) => {
          typed.current = true;
          onChange(e.target.value);
        }}
        placeholder="City, region"
      />
      {focused && places.length > 0 && (
        <ul id={listId} role="listbox" className="absolute inset-x-0 top-12 z-10 overflow-hidden rounded-tile border border-rule bg-paper-2 py-1 shadow-soft">
          {places.map((p) => (
            <li key={`${p.latitude},${p.longitude}`}>
              <button
                role="option"
                aria-selected={false}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  typed.current = false;
                  onChange(p.label);
                  setPlaces([]);
                }}
                className="flex h-11 w-full items-center px-4 text-left hover:bg-paper-3"
              >
                {p.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function InterestPicker({ values, onChange, suggestions, max = 8 }: { values: string[]; onChange: (v: string[]) => void; suggestions: string[]; max?: number }) {
  const [text, setText] = useState("");
  const has = (s: string) => values.some((v) => v.toLowerCase() === s.toLowerCase());
  const options = [...suggestions, ...values.filter((v) => !suggestions.some((s) => s.toLowerCase() === v.toLowerCase()))];
  const full = values.length >= max;

  const toggle = (s: string) => onChange(has(s) ? values.filter((v) => v.toLowerCase() !== s.toLowerCase()) : full ? values : [...values, s]);
  const addOwn = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" && e.key !== ",") return;
    e.preventDefault();
    const s = text.trim();
    if (s && !has(s) && !full) onChange([...values, s]);
    setText("");
  };

  return (
    <div className="flex flex-wrap gap-2 short:gap-1.5">
      {options.map((s) => {
        const on = has(s);
        return (
          <button
            key={s}
            type="button"
            aria-pressed={on}
            onClick={() => toggle(s)}
            disabled={!on && full}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 disabled:opacity-40 short:h-9 ${
              on ? "border-ink bg-ink text-on-ink" : "border-rule-strong text-ink-2 hover:border-ink hover:text-ink"
            }`}
          >
            <Icon name={on ? "check" : "plus"} className="size-3.5" strokeWidth={2.2} />
            {s}
          </button>
        );
      })}
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={addOwn}
        disabled={full}
        placeholder={full ? "That's eight" : "Add your own…"}
        aria-label="Add your own interest, then press Enter"
        className="h-10 w-36 rounded-full border border-dashed border-rule-strong bg-transparent px-4 text-sm placeholder:text-ink-3 focus:border-ink focus:outline-none short:h-9"
      />
    </div>
  );
}

export function FeedList({ values, onChange }: { values: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  const ok = /^https?:\/\/\S+\.\S+/.test(text.trim());
  return (
    <>
      {values.length > 0 && (
        <ul className="mb-3 space-y-1.5">
          {values.map((u) => (
            <li key={u} className="flex items-center gap-2 rounded-tile border border-rule py-1 pl-4 pr-1">
              <span className="type-mono flex-1 truncate text-ink-2">{u}</span>
              <IconButton icon="x" label={`Remove ${u}`} onClick={() => onChange(values.filter((x) => x !== u))} className="size-9" />
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <input className={fieldClass} value={text} onChange={(e) => setText(e.target.value)} placeholder="https://example.com/feed.xml" aria-label="RSS feed URL" inputMode="url" />
        <Button
          variant="outline"
          disabled={!ok || values.length >= 5}
          onClick={() => {
            onChange([...values, text.trim()]);
            setText("");
          }}
        >
          Add
        </Button>
      </div>
    </>
  );
}
