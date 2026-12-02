import { useState, type KeyboardEvent } from "react";
import { Icon } from "../../ui/Icon";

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
            className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium short:h-9 transition-colors duration-150 disabled:opacity-40 ${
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
        className="h-10 w-36 rounded-full border border-dashed short:h-9 border-rule-strong bg-transparent px-4 text-sm placeholder:text-ink-3 focus:border-ink focus:outline-none"
      />
    </div>
  );
}
