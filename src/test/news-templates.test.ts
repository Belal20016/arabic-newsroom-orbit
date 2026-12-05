import { describe, expect, it } from "vitest";
import { BREAKING_4x5, NEWS_TEMPLATES, QUOTE_NAVY_4x5, URGENT_RED_4x5, fitHeadline } from "@/lib/news-templates";

const measure = (s: string, size: number) => s.length * size * 0.5;

describe("breaking news template", () => {
  it("exports at 1229 × 1536", () => expect(BREAKING_4x5.output).toEqual({ w: 1229, h: 1536 }));
  it("keeps the original template beside the new template", () => {
    expect(NEWS_TEMPLATES.map((template) => template.id)).toEqual([BREAKING_4x5.id, URGENT_RED_4x5.id, QUOTE_NAVY_4x5.id]);
  });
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

describe("red urgent template", () => {
  it("preserves the uploaded design dimensions", () => {
    expect(URGENT_RED_4x5.output).toEqual({ w: 912, h: 1136 });
    expect(URGENT_RED_4x5.design).toEqual(URGENT_RED_4x5.output);
  });

  it("fits a long Arabic headline inside the editable area", () => {
    const h = URGENT_RED_4x5.headline;
    const long = "كلمة ".repeat(70).trim();
    const { size, lines } = fitHeadline(long, h, h.defaultSize, h.minSize, h.defaultLineHeight, measure);
    expect(size).toBeLessThan(h.defaultSize);
    expect(lines.length * size * h.defaultLineHeight).toBeLessThanOrEqual(h.h);
  });
});

describe("quote template", () => {
  it("exports every quote image at 1080 × 1300", () => expect(QUOTE_NAVY_4x5.output).toEqual({ w: 1080, h: 1300 }));
  it("uses a proportional photo area without stretching the portrait", () => {
    expect(QUOTE_NAVY_4x5.design).toEqual(QUOTE_NAVY_4x5.output);
    expect(QUOTE_NAVY_4x5.photo).toEqual({ x: 0, y: 0, w: 1080, h: 656 });
  });
  it("blends the portrait and lights the quote boundary", () => {
    expect(QUOTE_NAVY_4x5.portraitEffect).toEqual({ fadeHeight: 92, glowHeight: 20 });
  });
});
