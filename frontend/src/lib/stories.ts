import type { NewsItem, RankedItem, Ranking } from "../api/types";

export interface Row {
  item: NewsItem;
  rank?: RankedItem;
}

export function rankStories(news: NewsItem[], ranking: Ranking | null): Row[] {
  if (!ranking) return news.map((item) => ({ item }));
  const position = new Map(ranking.items.map((r, i) => [r.id, i]));
  const rows = news.map((item) => ({ item, rank: ranking.items.find((r) => r.id === item.id) }));
  const order = (row: Row) => (row.rank ? (row.rank.include ? 0 : 1000) + (position.get(row.rank.id) ?? 0) : 2000);
  return rows.sort((a, b) => order(a) - order(b));
}
