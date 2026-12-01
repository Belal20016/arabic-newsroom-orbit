import { describe, expect, it } from "vitest";
import { analyticsSummary } from "@/lib/analytics";
import type { Post } from "@/lib/types";

const post = (o: Partial<Post>): Post => ({ id: "1", title: "", body: "", platforms: ["x"], captions: {}, mediaIds: [], status: "draft", scheduledAt: null, createdAt: "2026-11-30T10:00:00Z", author: "أ", ...o });
const now = new Date("2026-12-01T10:00:00Z");

describe("analyticsSummary", () => {
  it("counts only posts created within the period", () => {
    const s = analyticsSummary([post({}), post({ createdAt: "2026-10-01T10:00:00Z" })], "7", now);
    expect(s.total).toBe(1);
  });
  it("counts each platform a post targets and groups by author", () => {
    const s = analyticsSummary([post({ platforms: ["x", "facebook"], status: "scheduled" }), post({ author: "ب" })], "all", now);
    expect(s.byPlatform.x).toBe(2);
    expect(s.byPlatform.facebook).toBe(1);
    expect(s.byStatus.scheduled).toBe(1);
    expect(s.byAuthor).toHaveLength(2);
  });
});
