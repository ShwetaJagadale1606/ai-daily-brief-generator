import { useCallback, useEffect, useRef, useState } from "react";
import { RequestError } from "../api/client";
import { speak } from "../api/endpoints";
import type { Tone } from "../api/types";
import { waveform } from "../lib/audioAnalysis";

export type SpeechStatus = "idle" | "loading" | "playing" | "paused" | "error";

export function useSpeechPlayer(text: string, tone: Tone) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const version = useRef(0);
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(text.length / 15);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    version.current++;
    setStatus("idle");
    setElapsed(0);
    setDuration(text.length / 15);
    setPeaks([]);
    setError(null);
    return () => {
      const el = audio.current;
      audio.current = null;
      el?.pause();
      if (el) URL.revokeObjectURL(el.src);
    };
  }, [text, tone]);

  const toggle = useCallback(async () => {
    if (status === "loading") return;
    if (status === "playing") {
      audio.current?.pause();
      setStatus("paused");
      return;
    }
    const v = version.current;
    try {
      if (!audio.current) {
        setStatus("loading");
        const blob = await speak(text, tone);
        if (v !== version.current) return;
        const el = new Audio(URL.createObjectURL(blob));
        el.ontimeupdate = () => setElapsed(el.currentTime);
        el.onloadedmetadata = () => setDuration(el.duration);
        el.onended = () => {
          setStatus("idle");
          setElapsed(0);
        };
        audio.current = el;
        waveform(blob).then((p) => v === version.current && setPeaks(p));
      }
      await audio.current.play();
      setStatus("playing");
    } catch (err) {
      setStatus("error");
      setError(err instanceof RequestError ? err.message : "Couldn't play the audio.");
    }
  }, [status, text, tone]);

  const seek = useCallback(
    (fraction: number) => {
      const el = audio.current;
      if (!el || !duration) return;
      el.currentTime = Math.max(0, Math.min(1, fraction)) * duration;
      setElapsed(el.currentTime);
    },
    [duration],
  );

  return { status, elapsed, duration, peaks, error, ready: !!audio.current, toggle, seek };
}

export type Speech = ReturnType<typeof useSpeechPlayer>;
