import type { KeyboardEvent, MouseEvent } from "react";
import type { Speech } from "../../hooks/useSpeechPlayer";
import { clock } from "../../lib/format";

const FLAT = Array.from({ length: 90 }, () => 0.14);

export function Waveform({ speech }: { speech: Speech }) {
  const { peaks, elapsed, duration, ready, seek } = speech;
  const bars = peaks.length ? peaks : FLAT;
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
          return (
            <rect
              key={k}
              x={k * pitch + pitch * 0.18}
              y={28 - h / 2}
              width={pitch * 0.64}
              height={h}
              rx={2}
              className={(k + 0.5) / bars.length <= progress ? "fill-red" : "fill-current opacity-30"}
            />
          );
        })}
      </svg>
    </div>
  );
}
