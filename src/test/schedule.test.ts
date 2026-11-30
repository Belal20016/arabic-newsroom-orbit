import { describe, expect, it } from "vitest";
import { isOverdue, rescheduleError, startOfWeek } from "@/lib/schedule";
import { sanitizeHtml } from "@/lib/sanitize";

const now = new Date("2026-11-30T12:00:00");

describe("schedule rules", () => {
  it("flags a scheduled post whose time passed", () => expect(isOverdue({ status: "scheduled", scheduledAt: "2026-11-30T10:00:00" }, now)).toBe(true));
  it("does not flag future or non-scheduled posts", () => {
    expect(isOverdue({ status: "scheduled", scheduledAt: "2026-12-01T10:00:00" }, now)).toBe(false);
    expect(isOverdue({ status: "draft", scheduledAt: "2026-11-01T10:00:00" }, now)).toBe(false);
  });
  it("rejects rescheduling to the past", () => expect(rescheduleError("2026-11-30T11:00", now)).not.toBeNull());
  it("accepts rescheduling to the future", () => expect(rescheduleError("2026-11-30T13:00", now)).toBeNull());
  it("weeks start on Saturday", () => expect(startOfWeek(now).getDay()).toBe(6));
});

describe("sanitizeHtml", () => {
  it("removes scripts and event handlers", () => {
    const out = sanitizeHtml('<p onclick="x()">خبر</p><script>alert(1)</script><a href="javascript:alert(1)">r</a>');
    expect(out).not.toMatch(/script|onclick|javascript/);
    expect(out).toContain("خبر");
  });
});
