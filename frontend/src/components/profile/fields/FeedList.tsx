import { useState } from "react";
import { Button, IconButton } from "../../ui/Button";
import { fieldClass } from "./fieldStyles";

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
