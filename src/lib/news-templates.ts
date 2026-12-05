import badge from "@/assets/templates/breaking_badge.png.asset.json";
import footer from "@/assets/templates/breaking_footer.png.asset.json";
import samplePhoto from "@/assets/templates/breaking_sample_photo.jpg.asset.json";
import logo from "@/assets/arabi365-logo.png.asset.json";
import urgentRedBackground from "@/assets/templates/urgent_red_background.png.asset.json";
import urgentRedThumbnail from "@/assets/templates/urgent_red_thumbnail.png.asset.json";
import quoteNavyBackground from "@/assets/templates/quote_navy_background.png.asset.json";
import quoteNavyThumbnail from "@/assets/templates/quote_navy_thumbnail.png.asset.json";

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

export interface GraphicNewsTemplate {
  id: string;
  name: string;
  design: { w: number; h: number };
  output: { w: number; h: number };
  /** Flattened fixed artwork; only the headline is drawn above it. */
  background: { src: string };
  headline: NewsTemplate["headline"];
  sampleHeadline: string;
  thumbnail: string;
  /** Optional extra single-line texts (e.g. speaker name and title). */
  extraTexts?: ExtraText[];
  /** Optional replaceable photo area; the logo is redrawn above a replaced photo. */
  photo?: Box;
  logo?: Box & { src: string };
  /** Soft portrait-to-panel blend and luminous quote divider, in design pixels. */
  portraitEffect?: { fadeHeight: number; glowHeight: number };
}

export interface ExtraText extends Box {
  id: string;
  label: string;
  color: string;
  size: number;
  weight: number;
  sample: string;
}

/**
 * Second, independent template reconstructed from the uploaded 912 × 1136 artwork.
 * The dotted header, urgent badge, red panel, decorations and social footer are fixed.
 */
export const URGENT_RED_4x5: GraphicNewsTemplate = {
  id: "arabi365-urgent-red-4x5",
  name: "ARABI365 Red Urgent 4:5",
  design: { w: 912, h: 1136 },
  output: { w: 912, h: 1136 },
  background: { src: urgentRedBackground.url },
  headline: { x: 40, y: 415, w: 832, h: 315, color: "#FFFFFF", font: "Cairo", weight: 800, defaultSize: 54, minSize: 26, defaultLineHeight: 1.7 },
  sampleHeadline: "ترمب لأكسيوس: لم أمنح الضوء الأخضر لنتنياهو لشن ضربات جديدة في إيران",
  thumbnail: urgentRedThumbnail.url,
};

export type AnyNewsTemplate = NewsTemplate | GraphicNewsTemplate;
/** Third template: the uploaded quote artwork, recomposed for a 1080 × 1300 export. */
export const QUOTE_NAVY_4x5: GraphicNewsTemplate = {
  id: "arabi365-quote-navy-4x5",
  name: "ARABI365 Quote 4:5",
  design: { w: 1080, h: 1300 },
  output: { w: 1080, h: 1300 },
  background: { src: quoteNavyBackground.url },
  headline: { x: 49, y: 725, w: 994, h: 220, color: "#FFFFFF", font: "Cairo", weight: 800, defaultSize: 51, minSize: 26, defaultLineHeight: 1.7 },
  sampleHeadline: "النصر في متناول أيدينا في إيران وسيتحقق في الوقت الذي أريده أنا",
  thumbnail: quoteNavyThumbnail.url,
  photo: { x: 0, y: 0, w: 1080, h: 656 },
  logo: { x: 820, y: 42, w: 218, h: 66, src: logo.url },
  portraitEffect: { fadeHeight: 92, glowHeight: 20 },
  extraTexts: [
    { id: "name", label: "اسم المتحدث", x: 491, y: 1107, w: 280, h: 70, color: "#FFFFFF", size: 37, weight: 800, sample: "دونالد ترامب" },
    { id: "title", label: "صفة المتحدث", x: 442, y: 1197, w: 358, h: 55, color: "#C9CDD6", size: 31, weight: 800, sample: "الرئيس الأميركي" },
  ],
};

export const NEWS_TEMPLATES: AnyNewsTemplate[] = [BREAKING_4x5, URGENT_RED_4x5, QUOTE_NAVY_4x5];

export function isGraphicTemplate(template: AnyNewsTemplate): template is GraphicNewsTemplate {
  return "background" in template;
}

export function hasPhotoArea(template: AnyNewsTemplate): boolean {
  return !isGraphicTemplate(template) || Boolean(template.photo);
}

export function templateThumbnail(template: AnyNewsTemplate): string {
  return isGraphicTemplate(template) ? template.thumbnail : template.samplePhoto;
}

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
