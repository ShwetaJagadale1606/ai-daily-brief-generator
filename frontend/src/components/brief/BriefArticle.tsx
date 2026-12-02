import { useMemo } from "react";
import type { Health, Tone } from "../../api/types";
import type { BriefState } from "../../hooks/useBriefStream";
import { useSpeechPlayer } from "../../hooks/useSpeechPlayer";
import { parseDraft, wordCount } from "../../lib/briefText";
import { TONES, type Profile } from "../../lib/profile";
import { AudioPlayer } from "../audio/AudioPlayer";
import { Card } from "../ui/Card";
import { BriefBody } from "./BriefBody";
import { BriefEmptyState } from "./BriefEmptyState";
import { BriefErrorState } from "./BriefErrorState";

interface Props {
  state: BriefState;
  profile: Profile;
  health: Health | null | undefined;
  onGenerate: (overrides?: Partial<Profile>) => void;
}

export function BriefArticle({ state, profile, health, onGenerate }: Props) {
  const streaming = state.status === "running";
  const parsed = useMemo(() => parseDraft(state.draft), [state.draft]);
  const tone = (state.result?.tone ?? profile.tone) as Tone;
  const finalBody = !streaming && state.result ? state.result.body : "";
  const headline = streaming ? parsed.headline : (state.result?.headline ?? parsed.headline);
  const speech = useSpeechPlayer(finalBody, tone);

  if (state.status === "error" && !state.result) return <BriefErrorState state={state} onRetry={() => onGenerate()} />;
  if (state.status === "idle" && !state.result) return <BriefEmptyState health={health} onGenerate={() => onGenerate()} />;

  const body = streaming ? parsed.body : (state.result?.body ?? parsed.body);
  const writtenAt = state.result ? new Date(state.result.generated_at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }) : null;

  return (
    <Card id="brief">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-ink-3">{streaming ? "Writing your brief…" : `Your brief${writtenAt ? ` · ${writtenAt}` : ""}`}</p>
        <div className="no-scrollbar flex max-w-full overflow-x-auto rounded-full bg-paper-3 p-1" role="group" aria-label="Tone">
          {TONES.map((t) => (
            <button
              key={t.id}
              disabled={streaming}
              aria-pressed={t.id === tone}
              onClick={() => t.id !== tone && onGenerate({ tone: t.id })}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors duration-150 disabled:opacity-50 ${
                t.id === tone ? "bg-paper-2 text-ink shadow-sm" : "text-ink-2 hover:text-ink"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <h1 className="type-headline mt-4 min-h-[1.2em] text-2xl leading-tight sm:text-3xl">
        {headline || (streaming ? <span className="skeleton inline-block h-[0.8em] w-2/3 align-middle" /> : "Today's brief")}
      </h1>

      {finalBody && health?.voice && <AudioPlayer speech={speech} />}
      {state.status === "error" && state.error && (
        <p className="mt-4 rounded-xl bg-red-wash px-4 py-3 text-sm text-red-ink" role="alert">
          {state.error.message} Showing your previous brief.
        </p>
      )}

      <BriefBody body={body} streaming={streaming} />

      <p className="mt-4 text-xs text-ink-3">
        {streaming ? `${wordCount(body)} words so far` : state.result ? `${state.result.word_count} words · written by gpt-oss-120b on Groq` : ""}
      </p>
    </Card>
  );
}
