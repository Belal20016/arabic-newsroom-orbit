import badge from "@/assets/templates/breaking_badge.png.asset.json";
import footer from "@/assets/templates/breaking_footer.png.asset.json";
import samplePhoto from "@/assets/templates/breaking_sample_photo.jpg.asset.json";
import logo from "@/assets/arabi365-logo.png.asset.json";

/**
 * A news image template made of fixed layers. Coordinates are in the
 * original design grid (`design`), and everything is scaled to `output`.
 */
export interface Box { x: number; y: number; w: number; h: number }
export interface NewsTemplate {
  id: string;
  name: string;
  design: { w: number; h: number };
  output: { w: number; h: number };
  photo: Box;
  panel: Box & { color: string };
  footer: Box & { src: string };
  badge: Box & { src: string };
  logo: Box & { src: string };
  /** Small red pointer on the photo's right edge, as in the original. */
  accent: { points: [number, number][]; color: string };
  headline: Box & { color: string; font: string; weight: number; defaultSize: number; minSize: number; defaultLineHeight: number };
  samplePhoto: string;
  sampleHeadline: string;
}

export const BREAKING_4x5: NewsTemplate = {
  id: "arabi365-breaking-4x5",
  name: "ARABI365 Breaking News 4:5",
  design: { w: 1080, h: 1350 },
  output: { w: 1229, h: 1536 },
  photo: { x: 0, y: 0, w: 1080, h: 783 },
  panel: { x: 0, y: 783, w: 1080, h: 497, color: "#D81A1A" },
  footer: { x: 0, y: 1280, w: 1080, h: 70, src: footer.url },
  badge: { x: 425, y: 699, w: 229, h: 107, src: badge.url },
  logo: { x: 845, y: 76, w: 182, h: 58, src: logo.url },
  accent: { points: [[926, 784], [964, 784], [945, 748]], color: "#D81A1A" },
  headline: { x: 70, y: 815, w: 940, h: 445, color: "#FFFFFF", font: "Cairo", weight: 800, defaultSize: 62, minSize: 30, defaultLineHeight: 1.55 },
  samplePhoto: samplePhoto.url,
  sampleHeadline: "روبيو: إنفيديا ستتعاون بالكامل مع أي تحقيق بشأن احتمال تحويل مسار الرقائق للصين",
};

export const NEWS_TEMPLATES = [BREAKING_4x5];

/** Greedy word wrap for one paragraph using a width measure. */
export function wrapWords(text: string, maxWidth: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  for (const para of text.split(/\n/)) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    let line = "";
    for (const w of words) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next) > maxWidth) { lines.push(line); line = w; } else line = next;
    }
    if (line) lines.push(line);
  }
  return lines;
}

/** Largest size ≤ preferred whose wrapped lines fit the box (falls back to minSize). */
export function fitHeadline(text: string, box: { w: number; h: number }, preferred: number, minSize: number, lineHeight: number, measureAt: (s: string, size: number) => number) {
  for (let size = preferred; size >= minSize; size -= 1) {
    const lines = wrapWords(text, box.w, (s) => measureAt(s, size));
    if (lines.length * size * lineHeight <= box.h && lines.every((l) => measureAt(l, size) <= box.w)) return { size, lines };
  }
  return { size: minSize, lines: wrapWords(text, box.w, (s) => measureAt(s, minSize)) };
}
