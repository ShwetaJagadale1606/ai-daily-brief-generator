import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Icon } from "../ui/Icon";

interface Props {
  enabled: boolean;
  busy: boolean;
  onSend: (text: string) => void;
}

export function Composer({ enabled, busy, onSend }: Props) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [text]);

  const send = () => {
    if (!text.trim() || busy || !enabled) return;
    onSend(text.trim());
    setText("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-[1.75rem] bg-[linear-gradient(100deg,oklch(0.82_0.1_45),oklch(0.93_0.03_20)_45%,oklch(0.74_0.13_265))] p-[1.5px] shadow-[0_18px_50px_-18px_oklch(0.55_0.15_265/0.55),0_8px_24px_-12px_oklch(0.7_0.12_45/0.45)]"
    >
      <div className="flex items-end gap-3 rounded-[calc(1.75rem-1.5px)] bg-paper-2/90 py-3 pl-6 pr-3 backdrop-blur-xl">
        <label htmlFor="ask-input" className="sr-only">
          Ask your assistant
        </label>
        <textarea
          id="ask-input"
          ref={box}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKey}
          disabled={!enabled}
          placeholder={enabled ? "Ask anything about today…" : "Your brief needs to finish first"}
          className="block min-h-[2.5rem] flex-1 resize-none bg-transparent py-1.5 text-lg leading-relaxed placeholder:text-ink-3 focus:outline-none disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={!enabled || busy || !text.trim()}
          aria-label="Send"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-ink transition-[transform,opacity] hover:bg-ink-2 active:scale-95 disabled:opacity-35"
        >
          <Icon name="arrow-up" className="size-5" />
        </button>
      </div>
    </form>
  );
}
