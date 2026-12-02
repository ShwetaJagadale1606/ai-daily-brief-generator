import { LayoutGroup } from "motion/react";
import { useMemo, useState } from "react";
import type { NewsItem, Ranking } from "../../api/types";
import { Button } from "../ui/Button";
import { rankStories } from "../../lib/stories";
import { StoryCard } from "./StoryCard";

const FIRST = 6;

export function TopStories({ news, ranking, loading, interests }: { news: NewsItem[]; ranking: Ranking | null; loading: boolean; interests: string[] }) {
  const [all, setAll] = useState(false);
  const rows = useMemo(() => rankStories(news, ranking), [news, ranking]);
  const shown = all ? rows : rows.slice(0, FIRST);

  return (
    <section aria-labelledby="stories-title" id="stories" className="scroll-mt-20">
      <div className="mb-4 flex items-end justify-between gap-3">
        <h2 id="stories-title" className="text-lg font-semibold">
          Top stories for you
        </h2>
        <p className="text-xs text-ink-3">{ranking ? "Ranked by AI" : news.length ? "Ranking…" : ""}</p>
      </div>

      {!news.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy={loading}>
          {Array.from({ length: 3 }, (_, i) => (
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
            {shown.map(({ item, rank }) => (
              <StoryCard key={item.id} item={item} rank={rank} interests={interests} />
            ))}
          </ul>
        </LayoutGroup>
      )}

      {rows.length > FIRST && (
        <div className="mt-5 flex justify-center">
          <Button variant="outline" iconRight={all ? "arrow-up" : "arrow-right"} onClick={() => setAll((a) => !a)}>
            {all ? "Show fewer" : `Show all ${rows.length} stories`}
          </Button>
        </div>
      )}
    </section>
  );
}
