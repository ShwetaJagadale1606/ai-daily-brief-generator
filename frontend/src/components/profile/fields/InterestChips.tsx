import { useState } from "react";
import { Icon } from "../../ui/Icon";
import { fieldClass } from "./fieldStyles";

export function InterestChips({ values, onChange, max, placeholder, suggestions }: { values: string[]; onChange: (v: string[]) => void; max: number; placeholder: string; suggestions: string[] }) {
  const [text, setText] = useState("");
  const add = (v: string) => {
    const s = v.trim();
    if (!s || values.length >= max || values.some((x) => x.toLowerCase() === s.toLowerCase())) return;
    onChange([...values, s]);
    setText("");
  };
  const rest = suggestions.filter((s) => !values.some((v) => v.toLowerCase() === s.toLowerCase()));
  return (
    <>
      <div className="flex flex-wrap gap-1.5">
        {values.map((v) => (
          <span key={v} className="inline-flex h-11 items-center gap-1 rounded-full bg-ink pl-4 pr-1 text-on-ink">
            <span className="type-label">{v}</span>
            <button onClick={() => onChange(values.filter((x) => x !== v))} aria-label={`Remove ${v}`} className="grid size-9 place-items-center rounded-full hover:bg-ink-2">
              <Icon name="x" className="size-3.5" />
            </button>
          </span>
        ))}
      </div>
      <input
        className={`${fieldClass} mt-3`}
        value={text}
        placeholder={values.length >= max ? "That's the maximum" : placeholder}
        disabled={values.length >= max}
        aria-label="Add an interest"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            add(text);
          }
        }}
      />
      {rest.length > 0 && values.length < max && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {rest.slice(0, 7).map((s) => (
            <button key={s} onClick={() => add(s)} className="type-label inline-flex h-11 items-center gap-1 rounded-full border border-rule-strong px-3.5 text-ink-2 hover:border-ink hover:text-ink">
              <Icon name="plus" className="size-3.5" /> {s}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
