import { MotionConfig } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { getHealth, type Health, type Profile } from "./api";
import { Assistant } from "./components/Assistant";
import { AgentSteps, BriefCard } from "./components/Brief";
import { Holidays } from "./components/Holidays";
import { Priorities } from "./components/Priorities";
import { ProfileDrawer, ProfileSetup } from "./components/Profile";
import { TopStories } from "./components/Stories";
import { DateBadge, TopBar } from "./components/ui";
import { WeatherCard } from "./components/Weather";
import { useAssistant, useBrief } from "./hooks";
import { clearProfile, greeting, loadProfile, longDate, saveProfile } from "./lib";

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(loadProfile);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [health, setHealth] = useState<Health | null | undefined>(undefined);
  const { state, generate } = useBrief();
  const assistant = useAssistant(state.status === "done" ? state.session : null, profile);
  const started = useRef(false);

  const save = (next: Profile, refresh: boolean) => {
    saveProfile(next);
    setProfile(next);
    if (refresh) void generate(next);
  };

  useEffect(() => {
    getHealth().then(setHealth);
  }, []);

  useEffect(() => {
    if (profile && health?.llm && !started.current) {
      started.current = true;
      void generate(profile);
    }
  }, [profile, health, generate]);

  if (!profile) return <ProfileSetup onDone={(p) => save(p, false)} />;

  const firstName = profile.name.split(" ")[0];
  const pending = state.status === "idle" || state.status === "running";
  return (
    <MotionConfig reducedMotion="user">
      <TopBar name={profile.name} busy={state.status === "running"} onRefresh={() => generate(profile)} onOpenProfile={() => setDrawerOpen(true)} />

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
          <AgentSteps state={state} />
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="min-w-0 space-y-6 lg:col-span-2">
            <BriefCard state={state} profile={profile} health={health} onGenerate={(changes = {}) => save({ ...profile, ...changes }, true)} />
            {state.brief && <Priorities priorities={state.brief.priorities} />}
          </div>
          <aside className="min-w-0 space-y-6" aria-label="Today at a glance">
            <WeatherCard weather={state.weather} location={profile.location} pending={pending} />
            <Holidays days={state.holidays} pending={pending} />
          </aside>
        </div>

        <div className="mt-10">
          <TopStories news={state.news} priorities={state.brief?.priorities ?? []} interests={profile.interests} pending={pending} />
        </div>
      </main>

      <Assistant name={firstName} turns={assistant.turns} ask={assistant.ask} busy={assistant.busy} enabled={state.status === "done"} />

      <ProfileDrawer
        open={drawerOpen}
        profile={profile}
        onClose={() => setDrawerOpen(false)}
        onSave={(next, refresh) => {
          save(next, refresh);
          setDrawerOpen(false);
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
