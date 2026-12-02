import { useState, type FormEvent, type ReactNode } from "react";
import { profileDraft, SUGGESTED_INTERESTS, TONES, type Profile } from "../../lib/profile";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { EventList } from "./fields/EventList";
import { fieldClass } from "./fields/fieldStyles";
import { FeedList } from "./fields/FeedList";
import { InterestPicker } from "./fields/InterestPicker";
import { LocationField } from "./fields/LocationField";
import { SetupShowcase } from "./SetupShowcase";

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

export function ProfileSetup({ onDone }: { onDone: (profile: Profile) => void }) {
  const [draft, setDraft] = useState<Profile>(profileDraft);
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const valid = draft.name.trim().length > 0 && draft.location.trim().length > 1;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onDone({ ...draft, name: draft.name.trim() });
  };

  return (
    <div className="min-h-dvh bg-paper-2 lg:grid lg:h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:overflow-hidden">
      <SetupShowcase name={draft.name} tone={draft.tone} city={draft.location} />

      <main className="flex px-5 py-8 sm:px-10 lg:overflow-y-auto lg:px-14 lg:py-10 lg:short:py-6">
        <form onSubmit={submit} className="m-auto w-full max-w-2xl">
          <p className="text-sm font-medium text-red-ink">Create your profile</p>
          <h1 className="mt-1.5 text-3xl font-semibold tracking-[-0.03em] xl:text-4xl xl:short:text-3xl">Let's set up your morning brief</h1>
          <p className="mt-1.5 text-sm text-ink-2">It takes half a minute. You can change any of this later from your profile.</p>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 short:mt-5">
            <Field label="Your name">
              <input
                id="setup-name"
                aria-label="Your name"
                className={fieldClass}
                value={draft.name}
                maxLength={40}
                autoFocus
                placeholder="e.g. Shweta"
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <Field label="Your city">
              <LocationField value={draft.location} onChange={(v) => set("location", v)} />
            </Field>
          </div>

          <Field className="mt-6 short:mt-4" label="What do you want to follow?" hint="Each one becomes a live news feed">
            <InterestPicker values={draft.interests} onChange={(v) => set("interests", v)} suggestions={SUGGESTED_INTERESTS} />
          </Field>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 short:mt-4">
            <Field label="RSS feeds" hint="Optional">
              <FeedList values={draft.feeds} onChange={(v) => set("feeds", v)} />
            </Field>
            <Field label="Today's events" hint="Optional · empty means a sample day">
              <EventList events={draft.events} onChange={(ev) => set("events", ev)} />
            </Field>
          </div>

          <Field className="mt-6 short:mt-4" label="How should it sound?">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="radiogroup" aria-label="Tone">
              {TONES.map((t) => {
                const on = draft.tone === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("tone", t.id)}
                    className={`rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 ${on ? "border-ink bg-paper-3" : "border-rule-strong hover:border-ink"}`}
                  >
                    <span className="flex h-5 items-center justify-between text-sm font-semibold">
                      {t.label}
                      {on && <Icon name="check" className="size-4 text-red-ink" strokeWidth={2.4} />}
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-3">{t.blurb}</span>
                  </button>
                );
              })}
            </div>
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
