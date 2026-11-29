import { PLATFORMS } from "./platforms";
import type { PlatformId } from "./types";

export interface ComposerState {
  platforms: PlatformId[];
  captions: Partial<Record<PlatformId, string>>;
  mediaCount: number;
  mode: "now" | "scheduled";
  scheduledAt: string; // datetime-local value
}

/** Returns Arabic error messages; empty array means the post is ready. */
export function validateComposer(s: ComposerState, now: Date = new Date()): string[] {
  const errors: string[] = [];
  if (s.platforms.length === 0) errors.push("اختر منصة واحدة على الأقل.");
  for (const p of s.platforms) {
    const text = (s.captions[p] ?? "").trim();
    const name = PLATFORMS[p].name;
    if (!text && !(p === "instagram" && s.mediaCount > 0)) errors.push(`اكتب نصاً لمنصة ${name}.`);
    if (text.length > PLATFORMS[p].captionLimit) errors.push(`نص ${name} يتجاوز ${PLATFORMS[p].captionLimit} حرفاً.`);
    if (p === "instagram" && s.mediaCount === 0) errors.push("إنستغرام يتطلب صورة أو فيديو.");
  }
  if (s.mode === "scheduled") {
    const t = new Date(s.scheduledAt);
    if (!s.scheduledAt || Number.isNaN(t.getTime())) errors.push("حدد موعد النشر.");
    else if (t.getTime() <= now.getTime()) errors.push("موعد الجدولة يجب أن يكون في المستقبل.");
  }
  return errors;
}

const ENTITIES: Record<string, string> = { nbsp: " ", lt: "<", gt: ">", quot: '"', "#39": "'", amp: "&" };

export const htmlToText = (html: string) =>
  html
    // A trailing <br> inside a non-empty block adds no visible line.
    .replace(/([^>])<br\s*\/?>(?=<\/(?:div|p|li|h\d|blockquote)>)/gi, "$1")
    // Both the start and the end of a block break the line; adjacent boundaries count once.
    .replace(/(?:<\/?(?:div|p|li|ul|ol|h\d|blockquote)\b[^>]*>)+/gi, "\u0001")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\u0001/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&(nbsp|lt|gt|quot|#39|amp);/g, (_, name: string) => ENTITIES[name] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
