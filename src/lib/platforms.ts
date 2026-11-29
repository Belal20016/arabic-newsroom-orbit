import type { Platform, PlatformId } from "./types";

export const PLATFORMS: Record<PlatformId, Platform> = {
  facebook: { id: "facebook", name: "فيسبوك", captionLimit: 63206 },
  instagram: { id: "instagram", name: "إنستغرام", captionLimit: 2200 },
  x: { id: "x", name: "إكس", captionLimit: 280 },
  telegram: { id: "telegram", name: "تيليغرام", captionLimit: 4096 },
};

export const PLATFORM_IDS: PlatformId[] = ["facebook", "instagram", "x", "telegram"];

export const STATUS_LABEL = {
  draft: "مسودة",
  scheduled: "مجدول",
  published: "منشور",
  failed: "فشل",
  ready: "جاهز للنشر",
} as const;
