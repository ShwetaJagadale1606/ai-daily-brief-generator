import { motion } from "motion/react";
import { useState } from "react";
import { summarizeStory, type StorySummary } from "../../api/endpoints";
import type { NewsItem, RankedItem } from "../../api/types";
import { relativeAge } from "../../lib/format";
import { Icon } from "../ui/Icon";
import { StoryCover, topicLabel } from "./StoryCover";

type SummaryState = { status: "idle" } | { status: "loading" } | { status: "done"; data: StorySummary } | { status: "error"; message: string };

const glass = "bg-white/15 text-white ring-1 ring-white/20 backdrop-blur-md";

export function StoryCard({ item, rank, interests }: { item: NewsItem; rank?: RankedItem; interests: string[] }) {
  const [summary, setSummary] = useState<SummaryState>({ status: "idle" });
  const open = summary.status !== "idle";

  const toggleSummary = async () => {
    if (summary.status === "done" || summary.status === "error") return setSummary({ status: "idle" });
    if (summary.status === "loading") return;
    setSummary({ status: "loading" });
    try {
      const data = await summarizeStory({ url: item.url, title: item.title, source: item.source, teaser: item.summary }, interests);
      setSummary({ status: "done", data });
    } catch (err) {
      setSummary({ status: "error", message: (err as Error).message || "Couldn't summarise this story." });
    }
  };

  return (
    <motion.li layout="position" transition={{ type: "spring", stiffness: 260, damping: 30 }} className="flex list-none">
      <article className="group relative isolate flex min-h-[28rem] w-full flex-col overflow-hidden rounded-3xl bg-[oklch(0.17_0.02_285)] p-4 text-white shadow-soft">
        <StoryCover item={item} />

        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {rank?.priority === "breaking" && <span className="inline-flex h-7 items-center rounded-full bg-red px-3 text-xs font-semibold text-on-red">Breaking</span>}
            {rank?.include && rank.priority !== "breaking" && <span className="inline-flex h-7 items-center rounded-full bg-white px-3 text-xs font-semibold text-ink">In your brief</span>}
            <span className={`inline-flex h-7 items-center rounded-full px-3 text-xs font-medium ${glass}`}>{topicLabel(item.topic)}</span>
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
          </p>
          {rank?.reason && !open && <p className="mt-2 line-clamp-2 text-sm leading-snug text-white/80">{rank.reason}</p>}

          {open && (
            <div className={`mt-3 rounded-2xl p-3.5 text-sm leading-relaxed ${glass}`} aria-live="polite">
              {summary.status === "loading" && (
                <div className="space-y-2" aria-label="Summarising">
                  <div className="h-3 w-full animate-pulse rounded-full bg-white/25" />
                  <div className="h-3 w-11/12 animate-pulse rounded-full bg-white/25" />
                  <div className="h-3 w-2/3 animate-pulse rounded-full bg-white/25" />
                </div>
              )}
              {summary.status === "done" && (
                <>
                  <p>{summary.data.summary}</p>
                  {summary.data.why && summary.data.why !== "Context only." && (
                    <p className="mt-2 text-white/85">
                      <span className="font-semibold text-white">Why it matters: </span>
                      {summary.data.why}
                    </p>
                  )}
                  {summary.data.basis === "headline" && <p className="mt-2 text-xs text-white/65">From the headline only; the full article couldn't be read here.</p>}
                </>
              )}
              {summary.status === "error" && <p>{summary.message}</p>}
            </div>
          )}

          <button
            type="button"
            onClick={toggleSummary}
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
