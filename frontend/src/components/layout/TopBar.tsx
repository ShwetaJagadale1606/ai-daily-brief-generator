import { initials } from "../../lib/profile";
import { Icon } from "../ui/Icon";

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="size-7" />
      <span className="text-lg font-semibold tracking-[-0.02em]">Daybreak</span>
    </span>
  );
}

interface Props {
  name: string;
  busy: boolean;
  onRefresh: () => void;
  onOpenProfile: () => void;
}

export function TopBar({ name, busy, onRefresh, onOpenProfile }: Props) {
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
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open your profile"
            className="flex h-11 items-center gap-2 rounded-full border border-rule pl-1 pr-3 transition-colors hover:bg-paper-3"
          >
            <span className="grid size-9 place-items-center rounded-full bg-red-wash text-sm font-semibold text-red-ink">{initials(name)}</span>
            <span className="hidden max-w-32 truncate text-sm font-medium sm:block">{name}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
