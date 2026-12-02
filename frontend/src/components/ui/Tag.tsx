import type { ReactNode } from "react";

type TagTone = "red" | "solid" | "ink" | "muted";

const TONE: Record<TagTone, string> = {
  red: "bg-red-wash text-red-ink",
  solid: "bg-red text-on-red",
  ink: "bg-ink text-on-ink",
  muted: "bg-paper-3 text-ink-2",
};

export function Tag({ children, tone = "muted", dot = false }: { children: ReactNode; tone?: TagTone; dot?: boolean }) {
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-medium ${TONE[tone]}`}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}
