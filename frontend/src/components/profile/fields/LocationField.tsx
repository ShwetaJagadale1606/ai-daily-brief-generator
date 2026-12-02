import { useEffect, useId, useRef, useState } from "react";
import { geocode, type Place } from "../../../api/endpoints";
import { Icon } from "../../ui/Icon";
import { fieldClass } from "./fieldStyles";

export function LocationField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [focused, setFocused] = useState(false);
  const listId = useId();
  const typed = useRef(false);

  useEffect(() => {
    if (!typed.current || value.trim().length < 2) return setPlaces([]);
    const ctrl = new AbortController();
    const t = setTimeout(() => geocode(value.split(",")[0], ctrl.signal).then(setPlaces).catch(() => {}), 220);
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
