import { LayoutGroup, motion } from "motion/react";
import { useState } from "react";
import { summarize, type NewsItem, type Priority, type StorySummary } from "../api";
import { relativeAge } from "../lib";
import { Button, Icon } from "./ui";

type SummaryState = { status: "idle" } | { status: "loading" } | { status: "done"; data: StorySummary } | { status: "error"; message: string };

const glass = "bg-white/15 text-white ring-1 ring-white/20 backdrop-blur-md";

function Cover({ image }: { image: string | null }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className="absolute inset-x-0 top-0 -z-10 h-60 overflow-hidden" aria-hidden>
      {image && !failed ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`size-full object-cover transition-[opacity,transform] duration-700 ease-out group-hover:scale-[1.04] ${loaded ? "opacity-100" : "opacity-0"}`}
        />
      ) : (
        <div className="size-full bg-[radial-gradient(90%_70%_at_70%_15%,oklch(0.55_0.17_330/0.6),oklch(0.45_0.15_285/0.35)_45%,transparent),oklch(0.2_0.02_285)]" />
      )}
      <div className="absolute inset-x-0 -bottom-px top-0 bg-linear-to-b from-black/0 from-35% to-[oklch(0.17_0.02_285)]" />
    </div>
  );
}

function StoryCard({ item, rank, interests }: { item: NewsItem; rank?: Priority; interests: string[] }) {
  const [summary, setSummary] = useState<SummaryState>({ status: "idle" });
  const open = summary.status !== "idle";

  const toggle = async () => {
    if (summary.status === "loading") return;
    if (open) return setSummary({ status: "idle" });
    setSummary({ status: "loading" });
    try {
      setSummary({ status: "done", data: await summarize(item, interests) });
    } catch (err) {
      setSummary({ status: "error", message: (err as Error).message });
    }
  };

  return (
    <motion.li layout="position" transition={{ type: "spring", stiffness: 260, damping: 30 }} className="flex list-none">
      <article className="group relative isolate flex min-h-[28rem] w-full flex-col overflow-hidden rounded-3xl bg-[oklch(0.17_0.02_285)] p-4 text-white shadow-soft">
        <Cover image={item.image} />

        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {rank?.level === "breaking" && <span className="inline-flex h-7 items-center rounded-full bg-red px-3 text-xs font-semibold text-on-red">Breaking</span>}
            {rank && rank.level !== "breaking" && <span className="inline-flex h-7 items-center rounded-full bg-white px-3 text-xs font-semibold text-ink">In your brief</span>}
            <span className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-medium ${glass}`}>{item.topic}</span>
          </div>
          <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Read “${item.title}” on ${item.source}`} className={`grid size-11 shrink-0 place-items-center rounded-2xl transition-colors hover:bg-white/25 ${glass}`}>
            <Icon name="arrow-up-right" className="size-5" />
          </a>
        </div>

        <div className="mt-auto pt-40">
          <h3 className="text-lg font-semibold leading-snug tracking-[-0.01em]">
            <a href={item.url} target="_blank" rel="noreferrer" className="hover:underline">
              {item.title}
            </a>
          </h3>
          <p className="mt-1 text-xs text-white/70">
            {item.source}
            {item.age_hours != null && ` · ${relativeAge(item.age_hours)}`}
            {item.outlets > 1 && ` · ${item.outlets} outlets`}
          </p>
          {rank && !open && <p className="mt-2 line-clamp-2 text-sm leading-snug text-white/80">{rank.reason}</p>}

          {open && (
            <div className={`mt-3 rounded-2xl p-3.5 text-sm leading-relaxed ${glass}`} aria-live="polite">
              {summary.status === "loading" && (
                <div className="space-y-2" aria-label="Summarising">
                  {["w-full", "w-11/12", "w-2/3"].map((w) => (
                    <div key={w} className={`h-3 ${w} animate-pulse rounded-full bg-white/25`} />
                  ))}
                </div>
              )}
              {summary.status === "done" && (
                <>
                  <p>{summary.data.summary}</p>
                  {summary.data.why && (
                    <p className="mt-2 text-white/85">
                      <span className="font-semibold text-white">Why it matters: </span>
                      {summary.data.why}
                    </p>
                  )}
                </>
              )}
              {summary.status === "error" && <p>{summary.message}</p>}
            </div>
          )}

          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-sm font-semibold text-ink transition-transform duration-150 hover:bg-paper-3 active:scale-[0.98]"
          >
            <Icon name="summary" className="size-4" />
            {summary.status === "loading" ? "Summarising…" : open ? "Hide summary" : "AI summary"}
          </button>
        </div>
      </article>
    </motion.li>
  );
}

export function TopStories({ news, priorities, interests, pending }: { news: NewsItem[]; priorities: Priority[]; interests: string[]; pending: boolean }) {
  const [all, setAll] = useState(false);
  const ranked = new Map(priorities.map((p, i) => [p.id, { p, i }]));
  const rows = [...news].sort((a, b) => (ranked.get(a.id)?.i ?? 99) - (ranked.get(b.id)?.i ?? 99));
  const shown = all ? rows : rows.slice(0, 6);

  return (
    <section aria-labelledby="stories-title" id="stories" className="scroll-mt-20">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="stories-title" className="text-lg font-semibold">
          Top stories for you
        </h2>
        <p className="text-xs text-ink-3">{priorities.length ? "Stories in your brief come first" : ""}</p>
      </div>

      {!news.length && !pending ? (
        <p className="text-sm text-ink-2">The agent didn't read the news for this brief.</p>
      ) : !news.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
          {[0, 1, 2].map((i) => (
            <li key={i} className="overflow-hidden rounded-2xl border border-rule bg-paper-2">
              <div className="aspect-[16/9] bg-paper-3" />
              <div className="space-y-2 p-4">
                <div className="skeleton h-4 w-24" />
                <div className="skeleton h-4 w-full" />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <LayoutGroup>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {shown.map((item) => (
              <StoryCard key={item.id} item={item} rank={ranked.get(item.id)?.p} interests={interests} />
            ))}
          </ul>
        </LayoutGroup>
      )}

      {rows.length > 6 && (
        <div className="mt-5 flex justify-center">
          <Button variant="outline" iconRight={all ? "arrow-up" : "arrow-right"} onClick={() => setAll((a) => !a)}>
            {all ? "Show fewer" : `Show all ${rows.length} stories`}
          </Button>
        </div>
      )}
    </section>
  );
}
