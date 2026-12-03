import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Profile, Tone } from "../api";
import { draftProfile, greeting, initials, SUGGESTED_INTERESTS, TONES } from "../lib";
import { FeedList, fieldClass, InterestPicker, LocationField } from "./Fields";
import { Button, Icon, IconButton, Logo } from "./ui";

const FEATURES = [
  { icon: "sun", text: "Weather that tells you what to wear and when to leave" },
  { icon: "sliders", text: "News ranked by an AI agent around what you follow" },
  { icon: "calendar", text: "India's holidays and festivals, with photos" },
  { icon: "speaker", text: "Read aloud in a natural Indian English voice" },
] as const;

const BARS = [5, 9, 14, 8, 12, 18, 11, 7, 15, 20, 13, 9, 16, 10, 6, 12, 17, 9, 13, 7, 11, 15, 8, 5];

function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="text-sm font-semibold">
        {label}
        {hint && <span className="ml-2 text-xs font-normal text-ink-3">{hint}</span>}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}

function ToneChoice({ value, onChange }: { value: Tone; onChange: (t: Tone) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Tone">
      {TONES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={value === t.id}
          onClick={() => onChange(t.id)}
          className={`rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 ${value === t.id ? "border-ink bg-paper-3" : "border-rule-strong hover:border-ink"}`}
        >
          <span className="flex h-5 items-center justify-between text-sm font-semibold">
            {t.label}
            {value === t.id && <Icon name="check" className="size-4 text-red-ink" strokeWidth={2.4} />}
          </span>
          <span className="mt-0.5 block text-xs text-ink-3">{t.blurb}</span>
        </button>
      ))}
    </div>
  );
}

function Showcase({ draft }: { draft: Profile }) {
  const sample = TONES.find((t) => t.id === draft.tone)?.sample;
  return (
    <aside
      className="grain relative isolate overflow-hidden px-6 py-8 text-white sm:px-10 lg:flex lg:h-dvh lg:flex-col lg:justify-between lg:px-12 lg:py-10 lg:short:py-8"
      style={{ background: "linear-gradient(170deg, oklch(0.36 0.11 295) 0%, oklch(0.47 0.15 330) 38%, oklch(0.6 0.17 20) 68%, oklch(0.78 0.14 60) 100%)" }}
    >
      <div className="pointer-events-none absolute -bottom-[45%] left-1/2 -z-10 aspect-square w-[150%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,oklch(0.92_0.1_80/0.6),oklch(0.8_0.15_55/0.3)_50%,transparent)]" />
      <Logo />
      <div className="mt-8 lg:mt-0">
        <h2 className="max-w-md text-3xl font-semibold leading-[1.08] tracking-[-0.03em] lg:text-4xl xl:text-5xl xl:short:text-4xl">Your day, briefed in two minutes.</h2>
        <p className="mt-4 max-w-md text-base leading-relaxed text-white/80 short:mt-3 short:text-sm">
          Daybreak's agent reads the weather, the news you care about and India's holiday calendar, then writes a short brief and reads it to you.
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
        <div className="rounded-2xl bg-paper-2 p-5 text-ink shadow-[0_30px_60px_-30px_oklch(0_0_0/0.6)]" aria-hidden>
          <p className="text-xs font-medium text-ink-3">
            {greeting()}, {draft.name.trim().split(" ")[0] || "there"} · {draft.location.split(",")[0] || "your city"}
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
            <span className="rounded-full bg-paper-3 px-2.5 py-1">25° · Clear all day</span>
            <span className="rounded-full bg-paper-3 px-2.5 py-1">Christmas in 3 weeks</span>
            <span className="rounded-full bg-paper-3 px-2.5 py-1">5 stories for you</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function ProfileSetup({ onDone }: { onDone: (profile: Profile) => void }) {
  const [draft, setDraft] = useState<Profile>(draftProfile);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const valid = draft.name.trim().length > 0 && draft.location.trim().length > 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onDone({ ...draft, name: draft.name.trim() });
  };

  return (
    <div className="min-h-dvh bg-paper-2 lg:grid lg:h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-hidden">
      <Showcase draft={draft} />
      <main className="flex px-5 py-8 sm:px-10 lg:overflow-y-auto lg:px-14 lg:py-10 lg:short:py-6">
        <form onSubmit={submit} className="m-auto w-full max-w-2xl">
          <p className="text-sm font-medium text-red-ink">Create your profile</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] xl:text-4xl xl:short:text-3xl">Let's set up your morning brief</h1>
          <p className="mt-1.5 text-sm text-ink-2">It takes half a minute. You can change any of this later from your profile.</p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 short:mt-5">
            <Field label="Your name">
              <input aria-label="Your name" className={fieldClass} value={draft.name} maxLength={40} autoFocus placeholder="e.g. Shweta" onChange={(e) => set("name", e.target.value)} />
            </Field>
            <Field label="Your city">
              <LocationField value={draft.location} onChange={(v) => set("location", v)} />
            </Field>
          </div>

          <Field className="mt-6 short:mt-4" label="What do you want to follow?" hint="Each one becomes a live news feed">
            <InterestPicker values={draft.interests} onChange={(v) => set("interests", v)} suggestions={SUGGESTED_INTERESTS} />
          </Field>

          <Field className="mt-6 short:mt-4" label="RSS feeds" hint="Optional">
            <FeedList values={draft.feeds} onChange={(v) => set("feeds", v)} />
          </Field>

          <Field className="mt-6 short:mt-4" label="How should it sound?">
            <ToneChoice value={draft.tone} onChange={(t) => set("tone", t)} />
          </Field>

          <div className="mt-7 flex flex-col-reverse gap-3 border-t border-rule pt-5 sm:flex-row sm:items-center sm:justify-between short:mt-5 short:pt-4">
            <p className="text-xs text-ink-3">Saved on this device only. No account or password needed.</p>
            <Button type="submit" className="h-12 px-7" disabled={!valid} iconRight="arrow-right">
              Open my brief
            </Button>
          </div>
        </form>
      </main>
    </div>
  );
}

function Group({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-rule py-6">
      <legend className="sr-only">{title}</legend>
      <p className="type-label text-ink">{title}</p>
      {hint && <p className="mt-1 text-xs text-ink-3">{hint}</p>}
      <div className="mt-4">{children}</div>
    </fieldset>
  );
}

interface DrawerProps {
  open: boolean;
  profile: Profile;
  onClose: () => void;
  onSave: (profile: Profile, refresh: boolean) => void;
  onSignOut: () => void;
}

export function ProfileDrawer({ open, profile, onClose, onSave, onSignOut }: DrawerProps) {
  const [draft, setDraft] = useState(profile);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const valid = draft.location.trim().length > 1 && draft.name.trim().length > 0;

  useEffect(() => {
    if (open) setDraft(profile);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal aria-labelledby="sheet-title">
          <motion.div
            className="absolute inset-0 bg-[oklch(0.15_0.01_60/0.45)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.25 } }}
            exit={{ opacity: 0, transition: { duration: 0.15, ease: "easeIn" } }}
            onClick={onClose}
          />
          <motion.aside
            className="absolute inset-y-0 right-0 flex w-full max-w-[30rem] flex-col bg-paper-2 shadow-soft"
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1, transition: { type: "spring", stiffness: 260, damping: 30 } }}
            exit={{ x: 24, opacity: 0, transition: { duration: 0.16, ease: "easeIn" } }}
          >
            <header className="flex items-center justify-between border-b border-rule px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-red-wash text-base font-semibold text-red-ink">{initials(draft.name)}</span>
                <div>
                  <h2 id="sheet-title" className="text-lg font-semibold leading-tight">
                    Your profile
                  </h2>
                  <p className="text-xs text-ink-3">Saved on this device</p>
                </div>
              </div>
              <IconButton icon="x" label="Close" onClick={onClose} />
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              <Group title="Name">
                <input className={fieldClass} placeholder="Your first name" value={draft.name} maxLength={40} onChange={(e) => set("name", e.target.value)} aria-label="Your first name" />
              </Group>
              <Group title="Location" hint="Used for weather, sunrise and local news.">
                <LocationField value={draft.location} onChange={(v) => set("location", v)} />
              </Group>
              <Group title="Interests" hint="Each becomes a live news search. Up to eight.">
                <InterestPicker values={draft.interests} onChange={(v) => set("interests", v)} suggestions={SUGGESTED_INTERESTS} />
              </Group>
              <Group title="RSS feeds" hint="Optional. Any public RSS or Atom URL, up to five.">
                <FeedList values={draft.feeds} onChange={(v) => set("feeds", v)} />
              </Group>
              <Group title="Tone">
                <ToneChoice value={draft.tone} onChange={(t) => set("tone", t)} />
              </Group>
            </div>

            <footer className="flex flex-wrap items-center gap-3 border-t border-rule px-6 py-4">
              <Button variant="ghost" onClick={onSignOut}>
                Sign out
              </Button>
              <span className="flex-1" />
              <Button variant="outline" onClick={() => onSave(draft, false)} disabled={!valid}>
                Save
              </Button>
              <Button icon="refresh" onClick={() => onSave(draft, true)} disabled={!valid}>
                Save & refresh
              </Button>
            </footer>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
