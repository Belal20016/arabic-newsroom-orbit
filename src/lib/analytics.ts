import type { PlatformId, Post, PostStatus } from "./types";

export type Period = "7" | "30" | "90" | "all";

/** Counts from our own posts only, filtered by creation date within the period. */
export function analyticsSummary(posts: Post[], period: Period, now: Date = new Date()) {
  const since = period === "all" ? 0 : now.getTime() - Number(period) * 86400000;
  const list = posts.filter((p) => new Date(p.createdAt).getTime() >= since);
  const byStatus: Record<PostStatus, number> = { draft: 0, scheduled: 0, ready: 0, published: 0, failed: 0 };
  const byPlatform: Record<PlatformId, number> = { facebook: 0, instagram: 0, x: 0, telegram: 0 };
  const authors = new Map<string, number>();
  const days = new Map<string, number>();
  for (const p of list) {
    byStatus[p.status] += 1;
    for (const pl of p.platforms) byPlatform[pl] += 1;
    authors.set(p.author, (authors.get(p.author) ?? 0) + 1);
    const d = new Date(p.createdAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    days.set(key, (days.get(key) ?? 0) + 1);
  }
  return {
    total: list.length,
    byStatus,
    byPlatform,
    byAuthor: [...authors].map(([author, count]) => ({ author, count })).sort((a, b) => b.count - a.count),
    byDay: [...days].map(([day, count]) => ({ day, count })).sort((a, b) => b.day.localeCompare(a.day)).slice(0, 14),
  };
}
