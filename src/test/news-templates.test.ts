import { describe, expect, it } from "vitest";
import { BREAKING_4x5, fitHeadline } from "@/lib/news-templates";

const measure = (s: string, size: number) => s.length * size * 0.5;

describe("breaking news template", () => {
  it("exports at 1229 × 1536", () => expect(BREAKING_4x5.output).toEqual({ w: 1229, h: 1536 }));
  it("shrinks a long headline until it fits the red panel", () => {
    const long = "كلمة ".repeat(80).trim();
    const { size, lines } = fitHeadline(long, { w: 940, h: 445 }, 62, 30, 1.5, measure);
    expect(size).toBeLessThan(62);
    expect(lines.length * size * 1.5).toBeLessThanOrEqual(445);
  });
  it("keeps the chosen size when the headline already fits", () => {
    expect(fitHeadline("خبر عاجل قصير", { w: 940, h: 445 }, 62, 30, 1.5, measure).size).toBe(62);
  });
});
