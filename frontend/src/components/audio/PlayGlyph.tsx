import type { Speech } from "../../hooks/useSpeechPlayer";
import { Icon } from "../ui/Icon";

export function PlayGlyph({ status, className = "size-5" }: { status: Speech["status"]; className?: string }) {
  if (status === "loading") return <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />;
  return <Icon name={status === "playing" ? "pause" : "play"} className={className} />;
}
