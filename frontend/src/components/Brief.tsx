import type { KeyboardEvent, MouseEvent } from "react";
import type { Health, Profile } from "../api";
import { useSpeech, type BriefState, type Speech, type ToolCall } from "../hooks";
import { clock, seconds, TONES } from "../lib";
import { Button, Card, Icon } from "./ui";

const STEPS = [
  { tool: "get_weather", label: "Weather", hint: "The agent checks the forecast where you are" },
  { tool: "get_news", label: "News", hint: "It reads the latest headlines for your interests" },
  { tool: "get_holidays", label: "Holidays", hint: "It checks India's holiday and festival calendar" },
  { tool: "Brief", label: "Rank and write", hint: "It decides what matters most and writes the brief" },
];

const wordCount = (text: string) => (text.match(/[\w'’-]+/g) ?? []).length;

function StepIcon({ status }: { status: ToolCall["status"] | "idle" }) {
  if (status === "running") return <span className="beacon relative block size-2.5 rounded-full bg-red" aria-label="in progress" />;
  if (status === "done") return <Icon name="check" className="size-4 text-ink" strokeWidth={2.4} aria-label="done" />;
  return <span className="block size-2.5 rounded-full border-[1.5px] border-rule-strong" aria-label="waiting" />;
}

export function AgentSteps({ state }: { state: BriefState }) {
  const running = state.status === "running";
  const toolsDone = state.calls.length > 0 && state.calls.every((c) => c.status === "done");
  return (
    <section aria-label="What the agent did" className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-rule bg-paper-2 px-4 py-3 sm:px-5">
      <ol className="flex flex-1 flex-wrap items-center gap-x-5 gap-y-2">
        {STEPS.map(({ tool, label, hint }, i) => {
          const call = state.calls.findLast((c) => c.name === tool);
          const writing = tool === "Brief" && running && toolsDone;
          const status = call?.status ?? (writing ? "running" : "idle");
          return (
            <li key={tool} className="flex items-center gap-2" title={hint}>
              {i > 0 && <Icon name="arrow-right" className="mr-3 hidden size-3.5 text-ink-3 sm:block" />}
              <span className="grid size-4 place-items-center">
                <StepIcon status={status} />
              </span>
              <span className={`text-sm font-medium ${status === "idle" ? "text-ink-3" : "text-ink"}`}>{label}</span>
              {call?.ended && <span className="type-mono text-ink-3">{seconds(call.ended - call.started)}</span>}
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-ink-3" aria-live="polite">
        {running ? "The agent is working…" : state.status === "done" ? `Ready in ${seconds(state.took)} · ReAct agent on Groq` : "ReAct agent · LangGraph on Groq"}
      </p>
    </section>
  );
}

function Waveform({ speech }: { speech: Speech }) {
  const { peaks, elapsed, duration, ready, seek } = speech;
  const bars = peaks.length ? peaks : Array.from({ length: 90 }, () => 0.14);
  const progress = duration ? elapsed / duration : 0;
  const pitch = 1000 / bars.length;
  const onClick = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    seek((e.clientX - r.left) / r.width);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const jump = { ArrowRight: 5, ArrowLeft: -5 }[e.key];
    if (jump && duration) {
      e.preventDefault();
      seek((elapsed + jump) / duration);
    }
  };
  return (
    <div
      role="slider"
      tabIndex={ready ? 0 : -1}
      aria-label="Playback position"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(elapsed)}
      aria-valuetext={`${clock(elapsed)} of ${clock(duration)}`}
      onClick={onClick}
      onKeyDown={onKey}
      className={`relative h-10 select-none rounded-md focus-visible:outline-offset-4 ${ready ? "cursor-pointer" : ""}`}
    >
      <svg viewBox="0 0 1000 56" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
        {bars.map((p, k) => {
          const h = Math.max(3, p * 44);
          return <rect key={k} x={k * pitch + pitch * 0.18} y={28 - h / 2} width={pitch * 0.64} height={h} rx={2} className={(k + 0.5) / bars.length <= progress ? "fill-red" : "fill-current opacity-30"} />;
        })}
      </svg>
    </div>
  );
}

function AudioPlayer({ speech }: { speech: Speech }) {
  return (
    <div role="region" aria-label="Listen to your brief" className="mt-5 rounded-xl border border-rule bg-paper-3 p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={speech.toggle}
          aria-label={speech.status === "playing" ? "Pause" : "Listen to your brief"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-red text-on-red transition-transform duration-150 hover:scale-[1.04] active:scale-95"
        >
          {speech.status === "loading" ? <span className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden /> : <Icon name={speech.status === "playing" ? "pause" : "play"} />}
        </button>
        <div className="min-w-0 flex-1">
          <Waveform speech={speech} />
        </div>
        <span className="type-mono shrink-0 text-ink-3">{speech.ready ? `${clock(speech.elapsed)} / ${clock(speech.duration)}` : `Listen · ~${clock(speech.duration)}`}</span>
      </div>
      <p className="mt-2 px-1 text-xs text-ink-3">{speech.error ?? "Read aloud in Indian English by Sarvam's Priya voice."}</p>
    </div>
  );
}

function Hint({ title, children }: { title: string; children: string }) {
  return (
    <div className="mt-5 rounded-xl bg-red-wash px-4 py-3 text-sm" role="status">
      <p className="font-medium text-red-ink">{title}</p>
      <p className="mt-1 font-mono text-xs text-ink-2">{children}</p>
    </div>
  );
}

interface Props {
  state: BriefState;
  profile: Profile;
  health: Health | null | undefined;
  onGenerate: (changes?: Partial<Profile>) => void;
}

export function BriefCard({ state, profile, health, onGenerate }: Props) {
  const brief = state.brief;
  const speech = useSpeech(brief?.body ?? "", profile.tone);

  if (state.status === "error")
    return (
      <Card id="brief">
        <div role="alert">
          <p className="text-xs font-medium text-red-ink">Couldn't write your brief</p>
          <h1 className="type-headline mt-3 text-2xl sm:text-3xl">Something went wrong</h1>
          <p className="mt-2 max-w-[36em] text-base leading-relaxed text-ink-2">{state.error}</p>
          <Button className="mt-6" icon="refresh" onClick={() => onGenerate()}>
            Try again
          </Button>
        </div>
      </Card>
    );

  if (state.status === "idle")
    return (
      <Card id="brief">
        <p className="text-xs font-medium text-ink-3">Your brief</p>
        <h1 className="type-headline mt-3 text-2xl sm:text-3xl">Ready when you are</h1>
        <p className="mt-2 max-w-[36em] text-base leading-relaxed text-ink-2">
          A ReAct agent checks your weather, news and India's holiday calendar, decides what matters most, then writes it up in about 200 words and reads it to you.
        </p>
        {health === null && <Hint title="The API isn't running">cd backend && uv run uvicorn app.main:app --port 8000</Hint>}
        {health?.llm === false && <Hint title="Add your Groq key">Set GROQ_API_KEY in backend/.env and restart the API.</Hint>}
        <Button className="mt-6" icon="play" onClick={() => onGenerate()} disabled={!health?.llm}>
          Write my brief
        </Button>
      </Card>
    );

  const writing = state.status === "running";
  return (
    <Card id="brief">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs font-medium text-ink-3">{writing ? "Writing your brief…" : "Your brief"}</p>
        <div className="no-scrollbar flex max-w-full overflow-x-auto rounded-full bg-paper-3 p-1" role="group" aria-label="Tone">
          {TONES.map((t) => (
            <button
              key={t.id}
              disabled={writing}
              aria-pressed={t.id === profile.tone}
              onClick={() => t.id !== profile.tone && onGenerate({ tone: t.id })}
              className={`h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors duration-150 disabled:opacity-50 ${t.id === profile.tone ? "bg-paper-2 text-ink shadow-sm" : "text-ink-2 hover:text-ink"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {writing || !brief ? (
        <div aria-busy>
          <div className="skeleton mt-5 h-8 w-2/3" />
          <div className="mt-7 space-y-3">
            {[92, 100, 86, 97, 64].map((w, i) => (
              <div key={i} className="skeleton h-4" style={{ width: `${w}%`, animationDelay: `${i * 120}ms` }} />
            ))}
          </div>
        </div>
      ) : (
        <>
          <h1 className="type-headline mt-4 text-2xl leading-tight sm:text-3xl">{brief.headline}</h1>
          {health?.voice && <AudioPlayer speech={speech} />}
          <div className="mt-6 space-y-4 text-base leading-[1.75] text-ink">
            {brief.body
              .split(/\n+/)
              .filter((p) => p.trim())
              .map((p, i) => (
                <p key={i}>{p}</p>
              ))}
          </div>
          <p className="mt-4 text-xs text-ink-3">{wordCount(brief.body)} words · written by gpt-oss-120b on Groq</p>
        </>
      )}
    </Card>
  );
}
