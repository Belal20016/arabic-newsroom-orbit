import { describe, expect, it } from "vitest";
import { htmlToText, validateComposer } from "@/lib/composer";

const base = { platforms: ["facebook" as const], captions: { facebook: "خبر" }, mediaCount: 0, mode: "now" as const, scheduledAt: "" };
const now = new Date("2026-11-28T12:00:00");

describe("validateComposer", () => {
  it("accepts a valid immediate post", () => expect(validateComposer(base, now)).toEqual([]));
  it("requires at least one platform", () => expect(validateComposer({ ...base, platforms: [] }, now).length).toBe(1));
  it("enforces X 280-char limit", () =>
    expect(validateComposer({ ...base, platforms: ["x"], captions: { x: "a".repeat(281) } }, now)).toContain("نص إكس يتجاوز 280 حرفاً."));
  it("requires media for Instagram", () =>
    expect(validateComposer({ ...base, platforms: ["instagram"], captions: { instagram: "x" } }, now)).toContain("إنستغرام يتطلب صورة أو فيديو."));
  it("rejects schedule in the past", () =>
    expect(validateComposer({ ...base, mode: "scheduled", scheduledAt: "2026-11-27T10:00" }, now)).toContain("موعد الجدولة يجب أن يكون في المستقبل."));
});

describe("htmlToText", () => {
  it("keeps line breaks between editor blocks", () => expect(htmlToText("a<div>b</div><div>c</div>")).toBe("a\nb\nc"));
  it("keeps an intentional blank line", () => expect(htmlToText("a<div><br></div><div>b</div>")).toBe("a\n\nb"));
  it("decodes entities once", () => expect(htmlToText("A &amp; B &lt;x&gt; &amp;lt;")).toBe("A & B <x> &lt;"));
});
