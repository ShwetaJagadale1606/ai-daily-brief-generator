import { MotionConfig } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { getHealth } from "./api/endpoints";
import type { CalendarEventIn, Health } from "./api/types";
import { AskPanel } from "./components/assistant/AskPanel";
import { BriefArticle } from "./components/brief/BriefArticle";
import { Priorities } from "./components/brief/Priorities";
import { DateBadge } from "./components/layout/DateBadge";
import { TopBar } from "./components/layout/TopBar";
import { AgentPipeline } from "./components/pipeline/AgentPipeline";
import { ProfileDrawer } from "./components/profile/ProfileDrawer";
import { ProfileSetup } from "./components/profile/ProfileSetup";
import { Schedule } from "./components/schedule/Schedule";
import { TopStories } from "./components/stories/TopStories";
import { WeatherCard } from "./components/weather/WeatherCard";
import { useAssistant } from "./hooks/useAssistant";
import { useBriefStream } from "./hooks/useBriefStream";
import { longDate } from "./lib/format";
import { clearProfile, greeting, loadProfile, saveProfile, toRequest, type Profile } from "./lib/profile";

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [health, setHealth] = useState<Health | null | undefined>(undefined);
  const { state, generate } = useBriefStream();
  const { turns, ask, busy } = useAssistant(state.snapshot);
  const started = useRef(false);

  const save = useCallback((next: Profile) => {
    setProfile(next);
    saveProfile(next);
  }, []);

  const write = useCallback(
    (overrides: Partial<Profile> = {}) => {
      if (!profile) return;
      const next = { ...profile, ...overrides };
      if (Object.keys(overrides).length) save(next);
      void generate(toRequest(next));
    },
    [profile, generate, save],
  );

  const addEvent = (event: CalendarEventIn) => {
    if (!profile) return;
    const today = state.calendar?.simulated
      ? state.calendar.events.map(({ title, start, end, location, kind }) => ({ id: crypto.randomUUID().slice(0, 8), title, start, end, location: location ?? undefined, kind }))
      : profile.events;
    write({ events: [...today, event] });
  };

  useEffect(() => {
    getHealth().then(setHealth);
  }, []);

  useEffect(() => {
    if (profile && health?.llm && !started.current) {
      started.current = true;
      void generate(toRequest(profile));
    }
  }, [profile, health, generate]);

  if (!profile) return <ProfileSetup onDone={save} />;

  const running = state.status === "running";
  const firstName = profile.name.split(" ")[0];

  return (
    <MotionConfig reducedMotion="user">
      <TopBar name={profile.name} busy={running} onRefresh={() => write()} onOpenProfile={() => setDrawerOpen(true)} />

      <main className="mx-auto max-w-[1360px] px-4 pb-4 pt-8 [overflow-wrap:break-word] sm:px-6 lg:px-8" data-idle={state.status === "idle" || undefined}>
        <div className="flex items-center gap-4">
          <DateBadge />
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
              {greeting()}, {firstName}
            </h1>
            <p className="mt-1 text-sm text-ink-2">
              {longDate()} · {profile.location.split(",")[0]}
            </p>
          </div>
        </div>

        <div className="mt-6">
          <AgentPipeline steps={state.steps} />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <BriefArticle state={state} profile={profile} health={health} onGenerate={write} />
            {state.ranking && !running && <Priorities ranking={state.ranking} news={state.news} weather={state.weather} calendar={state.calendar} />}
          </div>
          <aside className="min-w-0 space-y-6" aria-label="Today at a glance">
            <WeatherCard weather={state.weather} location={profile.location} />
            <Schedule day={state.calendar} onAdd={addEvent} />
          </aside>
        </div>

        <div className="mt-10">
          <TopStories news={state.news} ranking={state.ranking} loading={running} interests={profile.interests} />
        </div>

      </main>

      <AskPanel name={firstName} turns={turns} ask={ask} busy={busy} enabled={!!state.snapshot} />

      <ProfileDrawer
        open={drawerOpen}
        profile={profile}
        onClose={() => setDrawerOpen(false)}
        onSave={(next, refresh) => {
          save(next);
          setDrawerOpen(false);
          if (refresh) void generate(toRequest(next));
        }}
        onSignOut={() => {
          clearProfile();
          setDrawerOpen(false);
          setProfile(null);
          started.current = false;
        }}
      />
    </MotionConfig>
  );
}
