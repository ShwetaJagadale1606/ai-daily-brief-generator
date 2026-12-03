import type { ButtonHTMLAttributes, ReactNode, SVGProps } from "react";
import { initials } from "../lib";

export type IconName =
  | "play" | "pause" | "arrow-up-right" | "arrow-right" | "arrow-left" | "arrow-up" | "plus" | "x" | "sun" | "calendar"
  | "sliders" | "refresh" | "pin" | "check" | "alert" | "speaker" | "summary" | "spark" | "chevron-right";

const PATHS: Record<IconName, ReactNode> = {
  play: <path d="M8 5.5v13l10.5-6.5L8 5.5Z" fill="currentColor" stroke="none" />,
  pause: <><rect x="7" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none" /><rect x="13.6" y="5.5" width="3.4" height="13" rx="1" fill="currentColor" stroke="none" /></>,
  "arrow-up-right": <path d="M7 17 17 7M9 7h8v8" />,
  "arrow-right": <path d="M4 12h15m-6-6 6 6-6 6" />,
  "arrow-left": <path d="M20 12H5m6-6-6 6 6 6" />,
  "arrow-up": <path d="M12 19V5m-6 6 6-6 6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></>,
  calendar: <><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10.5h16M8.5 3.5v4M15.5 3.5v4" /></>,
  sliders: <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 4.5v5M8 14.5v5" />,
  refresh: <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4.5v4h-4" />,
  pin: <><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></>,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  "chevron-right": <path d="m9.5 6 6 6-6 6" />,
  alert: <path d="M12 7.5v6M12 16.8v.2" />,
  speaker: <><path d="M4.5 9.5h3l4.5-4v13l-4.5-4h-3z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></>,
  spark: <path d="M12 2.5 13.7 8l5.3-1.9-3.4 4.6 4.9 2.6-5.6.5.9 5.6-3.8-4.2L8.2 19.4l.9-5.6-5.6-.5 4.9-2.6L5 6.1 10.3 8Z" fill="currentColor" stroke="none" />,
  summary: <path d="M5 6.5h14M5 11h14M5 15.5h9M16.5 15l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1Z" />,
};

export function Icon({ name, className = "size-5", ...rest }: { name: IconName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className} {...rest}>
      {PATHS[name]}
    </svg>
  );
}

const BUTTON = {
  ink: "bg-ink text-on-ink hover:bg-ink-2",
  outline: "border border-rule-strong text-ink hover:border-ink hover:bg-paper-3",
  ghost: "text-ink-2 hover:text-ink hover:bg-paper-3",
};

export function Button({
  variant = "ink",
  icon,
  iconRight,
  children,
  className = "",
  ...rest
}: { variant?: keyof typeof BUTTON; icon?: IconName; iconRight?: IconName } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.97] disabled:pointer-events-none disabled:opacity-45 ${BUTTON[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} className="size-4" />}
      {children}
      {iconRight && <Icon name={iconRight} className="size-4" />}
    </button>
  );
}

export function IconButton({ icon, label, className = "", ...rest }: { icon: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition-colors duration-150 hover:bg-paper-3 hover:text-ink ${className}`}
      {...rest}
    >
      <Icon name={icon} className="size-5" />
    </button>
  );
}

export function Card({ title, id, children }: { title?: string; id?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={title} className="scroll-mt-20 rounded-2xl border border-rule bg-paper-2 p-5 shadow-soft sm:p-6">
      {title && <h2 className="mb-4 text-base font-semibold leading-tight">{title}</h2>}
      {children}
    </section>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span className="text-lg font-semibold tracking-[-0.02em]">Daybreak</span>
    </span>
  );
}

export function TopBar({ name, busy, onRefresh, onOpenProfile }: { name: string; busy: boolean; onRefresh: () => void; onOpenProfile: () => void }) {
  return (
    <header className="sticky top-0 z-30 border-b border-rule bg-paper-2/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Logo />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            title="Write a fresh brief"
            aria-label="Write a fresh brief"
            className="grid size-11 place-items-center rounded-full text-ink-2 transition-colors hover:bg-paper-3 hover:text-ink disabled:opacity-40"
          >
            <Icon name="refresh" className={`size-5 ${busy ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={onOpenProfile} aria-label="Open your profile" className="flex h-11 items-center gap-2 rounded-full border border-rule pl-1 pr-3 transition-colors hover:bg-paper-3">
            <span className="grid size-9 place-items-center rounded-full bg-red-wash text-sm font-semibold text-red-ink">{initials(name)}</span>
            <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{name}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function DateBadge({ date = new Date() }: { date?: Date }) {
  return (
    <div className="w-16 shrink-0 overflow-hidden rounded-2xl bg-paper-2 text-center shadow-soft ring-1 ring-rule" aria-hidden>
      <p className="bg-ink py-1 text-xs font-semibold tracking-[0.08em] text-on-ink">{date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</p>
      <p className="pt-1.5 text-2xl font-semibold leading-none tracking-[-0.02em]">{date.getDate()}</p>
      <p className="pb-2 pt-0.5 text-xs text-ink-3">{date.toLocaleDateString(undefined, { weekday: "short" })}</p>
    </div>
  );
}
