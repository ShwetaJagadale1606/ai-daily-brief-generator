import { AnimatePresence, motion, useSpring } from "motion/react";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { Turn } from "../hooks";
import { Icon, type IconName } from "./ui";

const SUGGESTIONS: { text: string; icon: IconName }[] = [
  { text: "What's the top news today?", icon: "summary" },
  { text: "When is the next holiday?", icon: "calendar" },
  { text: "What should I know first?", icon: "spark" },
];

const TOOL_LABELS: Record<string, string> = {
  get_weather: "Checked the weather",
  get_news: "Read the news",
  search_news: "Searched the news",
  get_holidays: "Checked the holiday calendar",
};

type Mood = "idle" | "happy" | "thinking" | "sad" | "sleepy" | "surprised" | "wink" | "listening";

type Eye = { width: string; height: string; borderRadius: string; y: string; x?: string; tilt: number; closed?: boolean };

const OPEN: Eye = { width: "1.15em", height: "2.3em", borderRadius: "1em", y: "0em", tilt: 0 };
const SMILE: Eye = { width: "1.7em", height: "0.95em", borderRadius: "1em 1em 0.25em 0.25em", y: "-0.4em", tilt: 0 };

const EYES: Record<Mood, [Eye, Eye]> = {
  idle: [OPEN, OPEN],
  happy: [SMILE, SMILE],
  thinking: [{ ...OPEN, width: "1em", height: "1.8em", y: "-0.9em" }, { ...OPEN, width: "1em", height: "1.8em", y: "-0.9em" }],
  sad: [{ width: "1.5em", height: "0.7em", borderRadius: "1em", y: "0.7em", tilt: 16 }, { width: "1.5em", height: "0.7em", borderRadius: "1em", y: "0.7em", tilt: -16 }],
  sleepy: [{ width: "1.6em", height: "0.42em", borderRadius: "1em", y: "0.6em", tilt: 0 }, { width: "1.6em", height: "0.42em", borderRadius: "1em", y: "0.6em", tilt: 0 }],
  surprised: [{ width: "1.8em", height: "1.8em", borderRadius: "50%", y: "-0.3em", tilt: 0 }, { width: "1.8em", height: "1.8em", borderRadius: "50%", y: "-0.3em", tilt: 0 }],
  wink: [{ ...OPEN, closed: true }, SMILE],
  listening: [{ ...OPEN, height: "1.7em", y: "0.6em", x: "-0.5em" }, { ...OPEN, height: "1.7em", y: "0.6em", x: "-0.5em" }],
};

const CHEEKY: Mood[] = ["happy", "wink"];

function useBlink(active: boolean) {
  const [blink, setBlink] = useState(false);
  const [glance, setGlance] = useState(0);
  useEffect(() => {
    if (!active) return;
    let timer: number;
    const loop = () => {
      timer = window.setTimeout(() => {
        if (Math.random() < 0.25) {
          setGlance(Math.random() < 0.5 ? -0.8 : 0.8);
          window.setTimeout(() => setGlance(0), 1100);
        } else {
          setBlink(true);
          window.setTimeout(() => setBlink(false), 130);
        }
        loop();
      }, 2200 + Math.random() * 3200);
    };
    loop();
    return () => window.clearTimeout(timer);
  }, [active]);
  return { blink: active && blink, glance: active ? glance : 0 };
}

function useGaze(track: boolean, size: number) {
  const ref = useRef<HTMLSpanElement>(null);
  const spring = { stiffness: 180, damping: 20, mass: 0.6 };
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const tilt = useSpring(0, spring);
  useEffect(() => {
    if (!track) {
      x.set(0);
      y.set(0);
      tilt.set(0);
      return;
    }
    const move = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = Math.max(-1, Math.min(1, (e.clientX - (box.left + box.width / 2)) / 320));
      const dy = Math.max(-1, Math.min(1, (e.clientY - (box.top + box.height / 2)) / 320));
      x.set(dx * size * 0.09);
      y.set(dy * size * 0.07);
      tilt.set(dx * 7);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [track, size, x, y, tilt]);
  return { ref, x, y, tilt };
}

function Buddy({ mood, size, look = 0, track = false }: { mood: Mood; size: number; look?: number; track?: boolean }) {
  const { blink, glance } = useBlink(mood === "idle" || mood === "listening");
  const gaze = useGaze(track && mood !== "thinking", size);
  const thinking = mood === "thinking";
  return (
    <motion.span ref={gaze.ref} className="relative block shrink-0" style={{ width: size, height: size, fontSize: size / 10, rotate: gaze.tilt }} aria-hidden>
      <motion.span
        className="absolute inset-0 rounded-[36%] shadow-[0_0.8em_2.4em_-0.6em_oklch(0.55_0.2_262/0.65),inset_0_-0.5em_1.2em_oklch(0.32_0.16_272/0.5),inset_0_0.4em_0.9em_oklch(1_0_0/0.35)]"
        style={{
          background: [
            "radial-gradient(55% 50% at 24% 22%, oklch(0.9 0.1 205 / 0.95), transparent 70%)",
            "radial-gradient(70% 70% at 88% 16%, oklch(0.7 0.15 300 / 0.7), transparent 70%)",
            "radial-gradient(80% 80% at 78% 96%, oklch(0.66 0.12 190 / 0.75), transparent 75%)",
            "linear-gradient(160deg, oklch(0.76 0.13 220), oklch(0.56 0.21 264) 55%, oklch(0.5 0.21 272))",
          ].join(", "),
        }}
        animate={mood === "surprised" ? { scaleX: [1, 1.08, 1], scaleY: [1, 0.9, 1] } : { scale: thinking ? [1, 1.04, 1] : [1, 1.02, 1] }}
        transition={mood === "surprised" ? { duration: 0.35 } : { duration: thinking ? 1.2 : 3.6, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.span className="absolute inset-0" style={{ x: gaze.x, y: gaze.y }}>
        <motion.span
          className="absolute inset-0 flex items-center justify-center gap-[1.7em]"
          animate={{ x: thinking ? ["0.5em", "-0.5em", "0.5em"] : `${glance + look}em` }}
          transition={thinking ? { duration: 1.6, repeat: Infinity, ease: "easeInOut" } : { type: "spring", stiffness: 300, damping: 24 }}
        >
          {EYES[mood].map((eye, i) => (
            <motion.span
              key={i}
              className="block bg-white shadow-[0_0_0.5em_oklch(1_0_0/0.95),0_0_1.3em_oklch(0.9_0.08_230/0.7)]"
              initial={false}
              animate={{
                width: eye.width,
                height: eye.height,
                borderRadius: eye.borderRadius,
                x: eye.x ?? "0em",
                y: eye.y,
                rotate: eye.tilt,
                scaleY: blink || eye.closed ? 0.12 : 1,
              }}
              transition={{ type: "spring", stiffness: 420, damping: 28, scaleY: { duration: 0.07 } }}
            />
          ))}
        </motion.span>
        {[-1, 1].map((side) => (
          <motion.span
            key={side}
            className="absolute top-[60%] h-[1em] w-[1.9em] rounded-full bg-[oklch(0.78_0.13_350/0.75)] blur-[0.3em]"
            style={{ [side < 0 ? "left" : "right"]: "16%" }}
            initial={false}
            animate={{ opacity: CHEEKY.includes(mood) ? 1 : 0, scale: CHEEKY.includes(mood) ? 1 : 0.6 }}
            transition={{ duration: 0.25 }}
          />
        ))}
      </motion.span>
    </motion.span>
  );
}

function sine(amplitude: number, wavelength: number): string {
  const points = Array.from({ length: 161 }, (_, i) => {
    const x = i * 5;
    return `${x},${(40 + amplitude * Math.sin((2 * Math.PI * x) / wavelength)).toFixed(1)}`;
  });
  return `M${points.join(" L")}`;
}

const WAVES = [
  { amplitude: 16, wavelength: 200, duration: 3.2, stroke: "oklch(0.98 0.01 250)", width: 1.6, opacity: 0.95 },
  { amplitude: 24, wavelength: 200, duration: 4.4, stroke: "oklch(0.72 0.16 250)", width: 1.4, opacity: 0.8 },
  { amplitude: 10, wavelength: 100, duration: 2.6, stroke: "oklch(0.62 0.2 265)", width: 1.2, opacity: 0.7 },
];

function Wave({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 400 80" className="h-11 w-full" aria-hidden>
      <defs>
        <linearGradient id="wave-fade" x1="0" x2="1">
          <stop offset="0" stopColor="white" stopOpacity="0" />
          <stop offset="0.25" stopColor="white" />
          <stop offset="0.75" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask id="wave-mask">
          <rect width="400" height="80" fill="url(#wave-fade)" />
        </mask>
        <filter id="wave-glow" x="-10%" y="-50%" width="120%" height="200%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <motion.g mask="url(#wave-mask)" filter="url(#wave-glow)" style={{ originY: "50%" }} animate={{ scaleY: active ? 1 : 0.25 }} transition={{ type: "spring", stiffness: 120, damping: 18 }}>
        {WAVES.map((w) => (
          <motion.path
            key={w.duration}
            d={sine(w.amplitude, w.wavelength)}
            fill="none"
            stroke={w.stroke}
            strokeWidth={w.width}
            strokeOpacity={w.opacity}
            strokeLinecap="round"
            animate={{ x: [0, -w.wavelength] }}
            transition={{ duration: w.duration, repeat: Infinity, ease: "linear" }}
          />
        ))}
      </motion.g>
    </svg>
  );
}

function Composer({ enabled, busy, onSend, onTyping }: { enabled: boolean; busy: boolean; onSend: (text: string) => void; onTyping: () => void }) {
  const [text, setText] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 110)}px`;
  }, [text]);

  const send = () => {
    if (!text.trim() || busy || !enabled) return;
    onSend(text.trim());
    setText("");
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send();
  };
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <form onSubmit={submit} className="flex items-end gap-2 rounded-[1.6rem] bg-white/8 p-1.5 pl-5 ring-1 ring-white/12 backdrop-blur-md transition-shadow focus-within:ring-white/30">
      <label htmlFor="ask-input" className="sr-only">
        Ask your assistant
      </label>
      <textarea
        id="ask-input"
        ref={box}
        rows={1}
        autoFocus
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          onTyping();
        }}
        onKeyDown={onKey}
        disabled={!enabled}
        placeholder={enabled ? "Ask about your day…" : "Your brief needs to finish first"}
        className="block min-h-11 flex-1 resize-none bg-transparent py-2.5 text-[0.95rem] leading-relaxed text-white placeholder:text-white/40 focus:outline-none disabled:cursor-not-allowed"
      />
      <button
        type="submit"
        disabled={!enabled || busy || !text.trim()}
        aria-label="Send"
        className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-[oklch(0.45_0.2_264)] shadow-[0_0_24px_-4px_oklch(0.65_0.2_258/0.9)] transition-[transform,opacity] active:scale-95 disabled:opacity-35 disabled:shadow-none"
      >
        <Icon name="arrow-up" className="size-5" strokeWidth={2} />
      </button>
    </form>
  );
}

function Inline({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) =>
        part.startsWith("**") ? (
          <strong key={i} className="rounded-md bg-[oklch(0.55_0.2_262/0.3)] px-1 py-px font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        ) : part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
          <em key={i} className="not-italic text-white">
            {part.slice(1, -1)}
          </em>
        ) : (
          part
        ),
      )}
    </>
  );
}

function RichText({ text }: { text: string }) {
  const blocks: { list: boolean; lines: string[] }[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const list = /^[-•*]\s+/.test(line);
    const clean = line.replace(/^[-•*]\s+/, "");
    const last = blocks.at(-1);
    if (last && last.list && list) last.lines.push(clean);
    else blocks.push({ list, lines: [clean] });
  }
  return (
    <div className="space-y-2 text-[0.95rem] leading-relaxed text-white/85">
      {blocks.map((b, i) =>
        b.list ? (
          <ul key={i} className="space-y-1.5">
            {b.lines.map((l, k) => (
              <li key={k} className="flex gap-2">
                <span className="mt-[0.6em] size-1.5 shrink-0 rounded-full bg-[oklch(0.72_0.16_250)]" />
                <span>
                  <Inline text={l} />
                </span>
              </li>
            ))}
          </ul>
        ) : /^\*\*[^*]+\*\*:?$/.test(b.lines[0]) ? (
          <p key={i} className="pt-1 text-sm font-semibold text-white">
            {b.lines[0].replace(/\*\*|:$/g, "")}
          </p>
        ) : (
          <p key={i}>
            <Inline text={b.lines[0]} />
          </p>
        ),
      )}
    </div>
  );
}

function Reply({ turn }: { turn: Turn }) {
  const thinking = turn.status === "thinking";
  return (
    <div className="flex items-end gap-2.5">
      <Buddy size={28} mood={thinking ? "thinking" : turn.status === "error" ? "sad" : "idle"} />
      <div className="min-w-0 max-w-[85%] rounded-[1.3rem] rounded-bl-md bg-white/8 px-4 py-3 ring-1 ring-white/10 backdrop-blur-sm">
        {turn.calls.length > 0 && (
          <ul className="mb-1.5 flex flex-wrap gap-x-3 gap-y-1" aria-label="What the assistant checked">
            {turn.calls.map((c) => (
              <li key={c.id} className="inline-flex items-center gap-1 text-xs font-medium text-white/50">
                {c.status === "done" ? <Icon name="check" className="size-3.5" strokeWidth={2.2} /> : <span className="size-1.5 animate-pulse rounded-full bg-[oklch(0.72_0.16_250)]" />}
                {TOOL_LABELS[c.name] ?? c.name}
              </li>
            ))}
          </ul>
        )}
        {thinking && !turn.answer ? (
          <span className="flex h-6 items-center gap-1" aria-label="Thinking">
            {[0, 1, 2].map((i) => (
              <motion.span key={i} className="size-1.5 rounded-full bg-white/70" animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
            ))}
          </span>
        ) : (
          turn.status === "error" ? (
            <p className="text-[0.95rem] leading-relaxed text-[oklch(0.78_0.12_25)]">{turn.answer}</p>
          ) : (
            <RichText text={turn.answer} />
          )
        )}
      </div>
    </div>
  );
}

interface Props {
  name: string;
  turns: Turn[];
  ask: (q: string) => void;
  busy: boolean;
  enabled: boolean;
}

export function Assistant({ name, turns, ask, busy, enabled }: Props) {
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(false);
  const [flash, setFlash] = useState<Mood | null>(null);
  const [nudge, setNudge] = useState(false);
  const [typing, setTyping] = useState(false);
  const [awake, setAwake] = useState(true);
  const end = useRef<HTMLDivElement>(null);
  const typingTimer = useRef(0);
  const last = turns.at(-1);

  const react = (m: Mood, ms: number) => {
    setFlash(m);
    window.setTimeout(() => setFlash((f) => (f === m ? null : f)), ms);
  };
  const onTyping = () => {
    setTyping(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setTyping(false), 1400);
  };
  const toggle = () => {
    react(open ? "happy" : "wink", 900);
    setOpen((o) => !o);
  };

  useEffect(() => {
    let timer = window.setTimeout(() => setAwake(false), 30000);
    const wake = () => {
      setAwake(true);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAwake(false), 30000);
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  useEffect(() => {
    if (!last || last.status === "thinking") return;
    setFlash(last.status === "error" ? "sad" : "happy");
    const t = window.setTimeout(() => setFlash(null), 2200);
    return () => window.clearTimeout(t);
  }, [last?.id, last?.status]);

  useEffect(() => {
    if (!enabled) return;
    setNudge(true);
    setFlash("happy");
    const t = window.setTimeout(() => {
      setNudge(false);
      setFlash(null);
    }, 5000);
    return () => window.clearTimeout(t);
  }, [enabled]);

  useEffect(() => {
    if (open) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const mood: Mood = busy ? "thinking" : (flash ?? (!enabled || !awake ? "sleepy" : typing ? "listening" : hover ? "happy" : "idle"));
  const empty = turns.length === 0;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="Daybreak assistant"
            className="fixed bottom-24 right-4 z-50 flex h-[min(40rem,calc(100dvh-8rem))] w-[min(26rem,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-[2rem] bg-[oklch(0.16_0.035_266)] text-white shadow-[0_40px_90px_-30px_oklch(0.3_0.15_265/0.8),0_0_0_1px_oklch(1_0_0/0.08)] sm:right-6"
            initial={{ opacity: 0, scale: 0.9, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { type: "spring", stiffness: 320, damping: 28 } }}
            exit={{ opacity: 0, scale: 0.94, y: 10, transition: { duration: 0.16, ease: "easeIn" } }}
          >
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <div className="absolute inset-x-0 bottom-0 h-3/5 bg-[radial-gradient(75%_55%_at_50%_108%,oklch(0.55_0.22_262/0.85),oklch(0.4_0.18_265/0.35)_45%,transparent_75%)]" />
              <div className="absolute inset-x-0 bottom-0 h-2/5 bg-[radial-gradient(oklch(1_0_0/0.09)_1px,transparent_1.2px)] bg-[length:14px_14px] [mask-image:linear-gradient(to_top,black,transparent)]" />
            </div>

            <header className="relative flex items-center gap-3 px-5 pb-3 pt-5">
              <Buddy size={40} mood={mood} track={open} />
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold leading-tight">Daybreak assistant</h2>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-white/55">
                  <span className={`size-1.5 rounded-full ${busy ? "animate-pulse bg-[oklch(0.78_0.14_230)]" : enabled ? "bg-[oklch(0.78_0.16_155)]" : "bg-white/40"}`} />
                  {busy ? "Thinking…" : enabled ? "Online · knows today's brief" : "Waiting for your brief"}
                </p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close the assistant" className="grid size-10 place-items-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white">
                <Icon name="x" className="size-4.5" />
              </button>
            </header>

            <div className="relative flex-1 overflow-y-auto px-5 pb-2" aria-live="polite">
              {empty ? (
                <div className="flex min-h-full flex-col">
                  <div className="flex flex-1 flex-col items-center justify-center py-2">
                    <motion.button
                      type="button"
                      aria-label="Say hello"
                      onClick={() => react("surprised", 600)}
                      onHoverStart={() => setHover(true)}
                      onHoverEnd={() => setHover(false)}
                      className="rounded-[36%]"
                      animate={{ y: [0, -6, 0] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                      whileTap={{ scaleX: 1.12, scaleY: 0.86 }}
                    >
                      <Buddy size={72} mood={mood} track />
                    </motion.button>
                  </div>
                  <p className="text-2xl font-semibold leading-[1.2] tracking-[-0.02em]">
                    <span className="text-white/45">Hi {name}, </span>
                    how can I help with your day?
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {SUGGESTIONS.map((s) => (
                      <button
                        key={s.text}
                        type="button"
                        disabled={!enabled || busy}
                        onClick={() => ask(s.text)}
                        className="group flex min-h-[5.5rem] flex-col justify-between rounded-2xl bg-white/6 p-3 last:col-span-2 text-left ring-1 ring-white/10 backdrop-blur-sm transition-colors hover:bg-white/12 disabled:opacity-40"
                      >
                        <span className="flex items-center justify-between">
                          <span className="grid size-8 place-items-center rounded-full bg-[oklch(0.56_0.2_262/0.35)] text-[oklch(0.86_0.08_240)]">
                            <Icon name={s.icon} className="size-4" />
                          </span>
                          <Icon name="arrow-up-right" className="size-4 text-white/40 transition-colors group-hover:text-white" />
                        </span>
                        <span className="mt-2 text-sm leading-snug text-white/85">{s.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  {turns.map((t) => (
                    <div key={t.id} className="space-y-3">
                      <p className="ml-auto w-fit max-w-[80%] rounded-[1.3rem] rounded-br-md bg-[linear-gradient(135deg,oklch(0.62_0.19_256),oklch(0.5_0.22_268))] px-4 py-2.5 text-[0.95rem] leading-relaxed text-white shadow-[0_10px_30px_-12px_oklch(0.55_0.22_262/0.9)]">
                        {t.question}
                      </p>
                      <Reply turn={t} />
                    </div>
                  ))}
                </div>
              )}
              <div ref={end} />
            </div>

            <div className="relative px-3 pb-3">
              <Wave active={busy} />
              <Composer enabled={enabled} busy={busy} onSend={ask} onTyping={onTyping} />
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {nudge && !open && (
          <motion.button
            type="button"
            onClick={() => setOpen(true)}
            className="fixed bottom-8 right-24 z-50 rounded-2xl rounded-br-md bg-[oklch(0.18_0.04_266)] px-4 py-2.5 text-left text-sm font-medium text-white shadow-[0_16px_40px_-16px_oklch(0.3_0.15_265/0.7)] ring-1 ring-white/10 sm:right-28"
            initial={{ opacity: 0, x: 12, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1, transition: { type: "spring", stiffness: 320, damping: 26 } }}
            exit={{ opacity: 0, x: 8, transition: { duration: 0.15 } }}
          >
            Your brief is ready. Ask me anything!
          </motion.button>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={toggle}
        onHoverStart={() => setHover(true)}
        onHoverEnd={() => setHover(false)}
        aria-expanded={open}
        aria-label={open ? "Close the assistant" : "Ask your assistant"}
        className="fixed bottom-5 right-5 z-50 rounded-[36%] sm:bottom-6 sm:right-6"
        animate={{ y: open ? 0 : [0, -5, 0] }}
        transition={open ? { duration: 0.2 } : { duration: 4, repeat: Infinity, ease: "easeInOut" }}
        whileHover={{ scale: 1.07 }}
        whileTap={{ scaleX: 1.12, scaleY: 0.86 }}
      >
        <Buddy size={64} mood={mood} look={open ? -0.6 : 0} track={!open} />
      </motion.button>
    </>
  );
}
