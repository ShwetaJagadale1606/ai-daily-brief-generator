import type { BriefState } from "../../hooks/useBriefStream";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export function BriefErrorState({ state, onRetry }: { state: BriefState; onRetry: () => void }) {
  const e = state.error!;
  const title =
    e.code === "llm_not_configured" || e.code === "auth" ? "Your brief needs a Groq key" : e.code === "api_unreachable" ? "Can't reach the server" : "Something went wrong";
  return (
    <Card id="brief">
      <div role="alert">
        <p className="text-xs font-medium text-red-ink">Couldn't write your brief</p>
        <h1 className="type-headline mt-3 text-2xl sm:text-3xl">{title}</h1>
        <p className="mt-2 max-w-[36em] text-base leading-relaxed text-ink-2">{e.message}</p>
        <Button className="mt-6" icon="refresh" onClick={onRetry}>
          Try again
        </Button>
      </div>
    </Card>
  );
}
