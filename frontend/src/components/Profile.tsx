import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Profile, Tone } from "../api";
import { draftProfile, initials, SUGGESTED_INTERESTS, TONES } from "../lib";
import { FeedList, fieldClass, InterestPicker, LocationField } from "./Fields";
import { Button, Icon, IconButton, Logo, type IconName } from "./ui";

const HORIZON = ["-24%", "-30%", "-36%"];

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
    <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Tone">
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

function Horizon({ step }: { step: number }) {
  return (
    <aside className="grain relative isolate m-3 flex min-h-64 flex-col overflow-hidden rounded-[1.75rem] bg-[oklch(0.14_0.04_266)] p-7 text-white sm:p-10 lg:m-4 lg:min-h-0 lg:p-12">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_40%_at_50%_100%,oklch(0.45_0.2_262/0.55),transparent_70%)]" aria-hidden />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-full -z-10 aspect-square w-[190%] -translate-x-1/2 rounded-full bg-[oklch(0.13_0.04_266)] shadow-[0_0_70px_14px_oklch(0.55_0.22_262/0.75),0_0_160px_40px_oklch(0.5_0.2_262/0.35),inset_0_40px_80px_-30px_oklch(0.6_0.2_258/0.7)] ring-2 ring-[oklch(0.86_0.09_240)]"
        initial={false}
        animate={{ y: HORIZON[step] }}
        transition={{ type: "spring", stiffness: 80, damping: 24 }}
      />
      <Logo />
      <div className="mt-12 lg:mt-20">
        <h2 className="max-w-lg text-3xl font-semibold leading-[1.04] tracking-[-0.035em] sm:text-5xl">Your day, briefed by sunrise.</h2>
        <p className="mt-4 max-w-sm text-base leading-relaxed text-white/65">Three quick things, then your first brief is written while you watch.</p>
      </div>
    </aside>
  );
}

function VoiceCard({ tone, selected, onSelect }: { tone: (typeof TONES)[number]; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={`flex flex-col rounded-xl p-3.5 text-left transition-[box-shadow,background-color] duration-150 short:p-3 ${
        selected ? "bg-[oklch(0.97_0.02_250)] ring-2 ring-[oklch(0.55_0.2_262)]" : "bg-paper-3 ring-1 ring-rule hover:ring-[oklch(0.55_0.2_262/0.4)]"
      }`}
    >
      <span className="flex items-center justify-between">
        <span className="text-sm font-semibold">{tone.label}</span>
        <span className={`grid size-5 place-items-center rounded-full ${selected ? "bg-[oklch(0.55_0.2_262)] text-white" : "ring-1 ring-rule-strong"}`}>
          {selected && <Icon name="check" className="size-3" strokeWidth={3} />}
        </span>
      </span>
      <span className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-2 short:mt-1">“{tone.sample}”</span>
    </button>
  );
}

function StepRow({ title, icon, open, done, summary, onOpen, children }: { title: string; icon: IconName; open: boolean; done: boolean; summary: string; onOpen: () => void; children: ReactNode }) {
  return (
    <li className={`overflow-hidden rounded-2xl bg-paper-2 text-ink transition-shadow duration-200 ${open ? "shadow-[0_18px_44px_-24px_oklch(0.35_0.12_262/0.55)] ring-1 ring-[oklch(0.55_0.2_262/0.35)]" : "ring-1 ring-[oklch(0.9_0.02_240)]"}`}>
      <button type="button" onClick={onOpen} aria-expanded={open} className="flex w-full items-center gap-3 px-4 py-3.5 text-left short:py-3">
        <span
          className={`grid size-5 shrink-0 place-items-center rounded-full transition-colors ${
            done ? "bg-[oklch(0.55_0.2_262)] text-white" : open ? "ring-2 ring-[oklch(0.55_0.2_262)]" : "ring-[1.5px] ring-ink-3/60"
          }`}
        >
          {done && <Icon name="check" className="size-3" strokeWidth={3} />}
        </span>
        <Icon name={icon} className={`size-5 shrink-0 ${done && !open ? "text-[oklch(0.5_0.18_262)]" : "text-ink-2"}`} />
        <span className={`flex-1 text-[0.95rem] font-medium ${done && !open ? "text-[oklch(0.45_0.16_262)]" : "text-ink"}`}>{title}</span>
        {done && !open && <span className="hidden max-w-[45%] truncate text-sm text-ink-3 sm:block">{summary}</span>}
        <Icon name="chevron-right" className={`size-4 shrink-0 text-ink-3 transition-transform duration-200 ${open ? "rotate-90" : ""}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1, transition: { duration: 0.28, ease: [0.32, 0.72, 0, 1] } }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.18, ease: "easeIn" } }}
          >
            <div className="border-t border-rule px-4 pb-4 pt-4 short:pb-3 short:pt-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function ProfileSetup({ onDone }: { onDone: (profile: Profile) => void }) {
  const [draft, setDraft] = useState<Profile>(draftProfile);
  const [open, setOpen] = useState(0);
  const [done, setDone] = useState([false, false, false]);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const valid = [draft.name.trim().length > 0 && draft.location.trim().length > 1, draft.interests.length > 0, true];
  const finished = done[0] && done[1] && valid.every(Boolean);
  const count = done.filter(Boolean).length;

  const complete = (i: number) => {
    if (!valid[i]) return;
    setDone((d) => d.map((v, k) => (k === i ? true : v)));
    setOpen(done.findIndex((v, k) => !v && k !== i));
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (open === 0 || (open === 1 && !done[1])) return complete(open);
    if (finished) onDone({ ...draft, name: draft.name.trim() });
  };

  const continueButton = (i: number) => (
    <div className="mt-4 flex justify-end short:mt-3">
      <Button type="submit" className="h-10 px-5" disabled={!valid[i]} iconRight="arrow-right">
        Continue
      </Button>
    </div>
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh bg-paper-2 lg:grid lg:h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:overflow-hidden">
        <Horizon step={count} />
        <main className="relative flex px-5 pb-10 pt-8 sm:px-12 lg:overflow-y-auto lg:px-16 lg:py-8 lg:short:py-5">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-80 bg-[radial-gradient(70%_80%_at_50%_100%,oklch(0.95_0.03_230/0.7),transparent)]" aria-hidden />
          <form onSubmit={submit} className="relative m-auto w-full max-w-[34rem]">
            <h1 className="text-[2.25rem] font-semibold leading-[1.08] tracking-[-0.035em] short:text-[1.9rem]">Welcome to Daybreak</h1>
            <p className="mt-2 text-base text-ink-2 short:mt-1 short:text-sm">We're glad you're here. Three quick things and your first brief is ready.</p>

            <section className="mt-7 rounded-[1.75rem] short:mt-5 bg-[radial-gradient(90%_70%_at_100%_0%,oklch(0.42_0.16_262/0.65),transparent_65%),radial-gradient(70%_60%_at_0%_100%,oklch(0.36_0.12_250/0.45),transparent_70%),linear-gradient(160deg,oklch(0.2_0.035_266),oklch(0.12_0.025_268))] p-4 text-white shadow-[0_30px_70px_-30px_oklch(0.2_0.08_265/0.8)] ring-1 ring-white/10 short:p-3 sm:p-5">
              <div className="flex items-start justify-between gap-3 px-1">
                <div>
                  <h2 className="text-lg font-semibold text-white">Set up your brief</h2>
                  <p className="mt-0.5 text-sm text-white/65">Finish these so the agent knows what to write.</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white ring-1 ring-white/15">
                  {count} of 3 done
                </span>
              </div>

              <ol className="mt-4 space-y-2 short:mt-3">
                <StepRow title="Tell us about you" icon="pin" open={open === 0} done={done[0]} summary={`${draft.name.trim()} · ${draft.location.split(",")[0]}`} onOpen={() => setOpen(open === 0 ? -1 : 0)}>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Your name">
                      <input aria-label="Your name" className={fieldClass} value={draft.name} maxLength={40} autoFocus placeholder="e.g. Shweta" onChange={(e) => set("name", e.target.value)} />
                    </Field>
                    <Field label="Your city">
                      <LocationField value={draft.location} onChange={(v) => set("location", v)} />
                    </Field>
                  </div>
                  {continueButton(0)}
                </StepRow>

                <StepRow title="Pick what you follow" icon="summary" open={open === 1} done={done[1]} summary={draft.interests.join(", ")} onOpen={() => setOpen(open === 1 ? -1 : 1)}>
                  <InterestPicker values={draft.interests} onChange={(v) => set("interests", v)} suggestions={SUGGESTED_INTERESTS} />
                  <p className="mt-3 text-xs text-ink-3">You can add your own RSS feeds later from your profile.</p>
                  {continueButton(1)}
                </StepRow>

                <StepRow title="Choose your voice" icon="speaker" open={open === 2} done={done[2]} summary={TONES.find((t) => t.id === draft.tone)?.label ?? ""} onOpen={() => setOpen(open === 2 ? -1 : 2)}>
                  <div className="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Tone">
                    {TONES.map((t) => (
                      <VoiceCard
                        key={t.id}
                        tone={t}
                        selected={draft.tone === t.id}
                        onSelect={() => {
                          set("tone", t.id);
                          setDone((d) => [d[0], d[1], true]);
                        }}
                      />
                    ))}
                  </div>
                </StepRow>
              </ol>
            </section>

            <button
              type="submit"
              disabled={!finished}
              className="mt-5 flex h-13 w-full items-center justify-center gap-2 rounded-full short:mt-4 short:h-12 bg-[oklch(0.5_0.21_264)] text-base font-semibold text-white shadow-[0_18px_40px_-16px_oklch(0.5_0.21_264/0.8)] transition-[transform,opacity,box-shadow] duration-150 hover:bg-[oklch(0.46_0.21_264)] active:scale-[0.98] disabled:opacity-35 disabled:shadow-none"
            >
              Write my first brief
              <Icon name="arrow-right" className="size-4" />
            </button>
            <p className="mt-3 text-center text-xs text-ink-3">Saved on this device only. No account or password needed.</p>
          </form>
        </main>
      </div>
    </MotionConfig>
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
