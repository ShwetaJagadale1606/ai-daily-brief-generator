import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { initials, SUGGESTED_INTERESTS, TONES, type Profile } from "../../lib/profile";
import { Button, IconButton } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { EventList } from "./fields/EventList";
import { fieldClass } from "./fields/fieldStyles";
import { FeedList } from "./fields/FeedList";
import { InterestChips } from "./fields/InterestChips";
import { LocationField } from "./fields/LocationField";
import { SettingsGroup } from "./SettingsGroup";

interface Props {
  open: boolean;
  profile: Profile;
  onClose: () => void;
  onSave: (e: Profile, generate: boolean) => void;
  onSignOut: () => void;
}

export function ProfileDrawer({ open, profile, onClose, onSave, onSignOut }: Props) {
  const [draft, setDraft] = useState(profile);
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

  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const valid = draft.location.trim().length > 1 && draft.name.trim().length > 0;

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
                  <h2 id="sheet-title" className="text-lg font-semibold leading-tight">Your profile</h2>
                  <p className="text-xs text-ink-3">Saved on this device</p>
                </div>
              </div>
              <IconButton icon="x" label="Close" onClick={onClose} />
            </header>

            <div className="flex-1 overflow-y-auto px-6">
              <SettingsGroup title="Name">
                <input className={fieldClass} placeholder="Your first name" value={draft.name} maxLength={40} onChange={(e) => set("name", e.target.value)} aria-label="Your first name" />
              </SettingsGroup>

              <SettingsGroup title="Location" hint="Used for weather, sunrise and local news.">
                <LocationField value={draft.location} onChange={(v) => set("location", v)} />
              </SettingsGroup>

              <SettingsGroup title="Interests" hint="Each becomes a live news search. Up to eight.">
                <InterestChips values={draft.interests} onChange={(v) => set("interests", v)} max={8} placeholder="Add a topic and press Enter" suggestions={SUGGESTED_INTERESTS} />
              </SettingsGroup>

              <SettingsGroup title="RSS feeds" hint="Optional. Any public RSS or Atom URL, up to five.">
                <FeedList values={draft.feeds} onChange={(v) => set("feeds", v)} />
              </SettingsGroup>

              <SettingsGroup title="Tone">
                <div className="grid gap-2" role="radiogroup" aria-label="Tone">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      role="radio"
                      aria-checked={draft.tone === t.id}
                      onClick={() => set("tone", t.id)}
                      className={`rounded-tile border px-4 py-3 text-left transition-colors duration-150 ${draft.tone === t.id ? "border-ink bg-paper" : "border-rule hover:border-rule-strong"}`}
                    >
                      <span className="flex items-center justify-between">
                        <span className="type-label">{t.label}</span>
                        {draft.tone === t.id && <Icon name="check" className="size-4 text-red-ink" />}
                      </span>
                      <span className="mt-1.5 block text-base leading-snug text-ink-2">{t.sample}</span>
                    </button>
                  ))}
                </div>
              </SettingsGroup>

              <SettingsGroup title="Calendar" hint="Today's events. Leave it empty for a realistic sample day.">
                <EventList events={draft.events} onChange={(ev) => set("events", ev)} />
              </SettingsGroup>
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
