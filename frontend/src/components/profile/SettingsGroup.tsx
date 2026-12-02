import type { ReactNode } from "react";

export function SettingsGroup({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-rule py-6">
      <legend className="sr-only">{title}</legend>
      <p className="type-label text-ink">{title}</p>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
      <div className="mt-4">{children}</div>
    </fieldset>
  );
}
