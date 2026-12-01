import type { Reading } from "./schemas";

/** "Currently" (no end date), then finished entries grouped by the year they ended, newest first. */
export function groupReading<R extends Reading & { _id: string }>(items: R[]) {
  const current = items.filter((r) => !r.end).sort((a, b) => (a.start < b.start ? 1 : -1));
  const years = new Map<string, R[]>();
  for (const r of items.filter((x) => x.end)) {
    const y = r.end!.slice(0, 4);
    years.set(y, [...(years.get(y) ?? []), r]);
  }
  const finished = [...years.entries()]
    .sort(([a], [b]) => (a < b ? 1 : -1))
    .map(([year, list]) => ({
      year,
      items: list.sort((a, b) => (a.end! < b.end! ? 1 : -1)),
      books: list.filter((r) => r.kind === "book").length,
      podcasts: list.filter((r) => r.kind === "podcast").length,
    }));
  return { current, finished };
}

export const countLabel = (books: number, podcasts: number) =>
  [books ? `${books} ${books === 1 ? "book" : "books"}` : "", podcasts ? `${podcasts} ${podcasts === 1 ? "podcast" : "podcasts"}` : ""].filter(Boolean).join(", ") || "Nothing yet";
