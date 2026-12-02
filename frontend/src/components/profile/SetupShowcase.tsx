import type { Tone } from "../../api/types";
import { greeting, TONES } from "../../lib/profile";
import { Logo } from "../layout/TopBar";
import { Icon } from "../ui/Icon";

const FEATURES = [
  { icon: "sun", text: "Weather that tells you what to wear and when to leave" },
  { icon: "sliders", text: "News ranked by an AI editor around what you follow" },
  { icon: "speaker", text: "Read aloud in a natural Indian English voice" },
] as const;

const BARS = [5, 9, 14, 8, 12, 18, 11, 7, 15, 20, 13, 9, 16, 10, 6, 12, 17, 9, 13, 7, 11, 15, 8, 5];

function PreviewCard({ name, tone, city }: { name: string; tone: Tone; city: string }) {
  const sample = TONES.find((t) => t.id === tone)?.sample ?? "";
  return (
    <div className="rounded-2xl bg-paper-2 p-5 text-ink shadow-[0_30px_60px_-30px_oklch(0_0_0/0.6)]" aria-hidden>
      <p className="text-xs font-medium text-ink-3">
        {greeting()}, {name.trim().split(" ")[0] || "there"} · {city.split(",")[0] || "your city"}
      </p>
      <p className="mt-2 text-lg font-semibold leading-snug tracking-[-0.01em]">{sample}</p>
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-paper-3 p-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-red text-on-red">
          <Icon name="play" className="size-4" />
        </span>
        <span className="flex h-6 flex-1 items-center gap-[3px] overflow-hidden">
          {BARS.map((h, i) => (
            <span key={i} className={`w-[3px] shrink-0 rounded-full ${i < 8 ? "bg-red" : "bg-ink/25"}`} style={{ height: h }} />
          ))}
        </span>
        <span className="type-mono text-ink-3">1:12</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium text-ink-2">
        <span className="rounded-full bg-paper-3 px-2.5 py-1">13° · Rain after 4 PM</span>
        <span className="rounded-full bg-paper-3 px-2.5 py-1">3 meetings</span>
        <span className="rounded-full bg-paper-3 px-2.5 py-1">5 stories for you</span>
      </div>
    </div>
  );
}

export function SetupShowcase({ name, tone, city }: { name: string; tone: Tone; city: string }) {
  return (
    <aside
      className="grain relative isolate overflow-hidden px-6 py-8 text-white sm:px-10 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:px-12 lg:py-10 lg:short:py-8"
      style={{ background: "linear-gradient(170deg, oklch(0.36 0.11 295) 0%, oklch(0.47 0.15 330) 38%, oklch(0.6 0.17 20) 68%, oklch(0.78 0.14 60) 100%)" }}
    >
      <div className="pointer-events-none absolute -bottom-[45%] left-1/2 -z-10 aspect-square w-[150%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.92_0.1_80/0.6),oklch(0.8_0.15_55/0.3)_50%,transparent)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-px bg-white/10" />

      <Logo />

      <div className="mt-8 lg:mt-0">
        <h2 className="max-w-md text-3xl font-semibold leading-[1.08] tracking-[-0.03em] lg:text-4xl xl:text-5xl xl:short:text-4xl">Your day, briefed in two minutes.</h2>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/80 short:mt-3 short:text-sm">
          Daybreak reads the weather, the news you care about and your calendar, then writes a short brief and reads it to you.
        </p>
        <ul className="mt-7 hidden space-y-3 lg:block lg:short:hidden">
          {FEATURES.map((f) => (
            <li key={f.text} className="flex items-center gap-3 text-sm text-white/85">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10">
                <Icon name={f.icon} className="size-4" />
              </span>
              {f.text}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8 hidden max-w-md lg:block">
        <p className="mb-3 text-xs font-medium uppercase tracking-[0.08em] text-white/55">Preview</p>
        <PreviewCard name={name} tone={tone} city={city} />
      </div>
    </aside>
  );
}
