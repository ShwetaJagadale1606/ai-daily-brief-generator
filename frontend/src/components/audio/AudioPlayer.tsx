import type { Speech } from "../../hooks/useSpeechPlayer";
import { clock } from "../../lib/format";
import { PlayGlyph } from "./PlayGlyph";
import { Waveform } from "./Waveform";

export function AudioPlayer({ speech }: { speech: Speech }) {
  return (
    <div role="region" aria-label="Listen to your brief" className="mt-5 rounded-xl border border-rule bg-paper-3 p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={speech.toggle}
          aria-label={speech.status === "playing" ? "Pause" : "Listen to your brief"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-red text-on-red transition-transform duration-150 hover:scale-[1.04] active:scale-95"
        >
          <PlayGlyph status={speech.status} />
        </button>
        <div className="min-w-0 flex-1">
          <Waveform speech={speech} />
        </div>
        <span className="type-mono shrink-0 text-ink-3">
          {speech.ready ? `${clock(speech.elapsed)} / ${clock(speech.duration)}` : `Listen · ~${clock(speech.duration)}`}
        </span>
      </div>
      <p className="mt-2 px-1 text-xs text-ink-3">
        {speech.error ?? "Read aloud in Indian English by Sarvam's Priya voice."}
      </p>
    </div>
  );
}
