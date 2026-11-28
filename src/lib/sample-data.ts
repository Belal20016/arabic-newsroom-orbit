// Sample data for the frontend-only phase. Replace via src/lib/repository.ts
// when Supabase and official platform APIs are connected.
import type { ActivityItem, MediaAsset, Post, PublishLog, SocialAccount } from "./types";

const day = (offsetDays: number, hour = 10, minute = 0) => {
  const d = new Date("2026-11-28T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + offsetDays);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
};

export const sampleAccounts: SocialAccount[] = [
  { id: "a1", platform: "facebook", displayName: "عربي 365", handle: "arabi365news", connection: "not_connected", followers: null },
  { id: "a2", platform: "instagram", displayName: "عربي 365", handle: "@arabi365", connection: "not_connected", followers: null },
  { id: "a3", platform: "x", displayName: "عربي 365 | عاجل", handle: "@arabi365", connection: "not_connected", followers: null },
  { id: "a4", platform: "telegram", displayName: "قناة عربي 365", handle: "t.me/arabi365", connection: "not_connected", followers: null },
];

const img = (seed: string) => `https://picsum.photos/seed/${seed}/800/600`;

export const sampleMedia: MediaAsset[] = [
  { id: "m1", kind: "image", name: "قمة-الرياض.jpg", url: img("summit"), sizeKb: 842, createdAt: day(-1) },
  { id: "m2", kind: "image", name: "أسواق-المال.jpg", url: img("market"), sizeKb: 615, createdAt: day(-1) },
  { id: "m3", kind: "video", name: "تقرير-الطقس.mp4", url: img("weather"), sizeKb: 18400, createdAt: day(-2), durationSec: 94 },
  { id: "m4", kind: "image", name: "مباراة-النهائي.jpg", url: img("stadium"), sizeKb: 1203, createdAt: day(-2) },
  { id: "m5", kind: "image", name: "معرض-الكتاب.jpg", url: img("books"), sizeKb: 534, createdAt: day(-3) },
  { id: "m6", kind: "video", name: "مقابلة-خاصة.mp4", url: img("interview"), sizeKb: 46200, createdAt: day(-4), durationSec: 412 },
  { id: "m7", kind: "image", name: "تقنية-ذكاء.jpg", url: img("tech"), sizeKb: 710, createdAt: day(-5) },
  { id: "m8", kind: "image", name: "مدينة-ليلاً.jpg", url: img("citynight"), sizeKb: 990, createdAt: day(-6) },
];

export const samplePosts: Post[] = [
  { id: "p1", title: "انطلاق أعمال القمة الاقتصادية العربية", body: "", platforms: ["facebook", "x", "telegram"], captions: {}, mediaIds: ["m1"], status: "scheduled", scheduledAt: day(0, 18, 0), createdAt: day(-1), author: "سارة خليل" },
  { id: "p2", title: "مؤشرات البورصة تغلق على ارتفاع", body: "", platforms: ["x", "telegram"], captions: {}, mediaIds: ["m2"], status: "scheduled", scheduledAt: day(1, 9, 30), createdAt: day(-1), author: "أحمد يوسف" },
  { id: "p3", title: "تقرير: موجة أمطار تضرب المنطقة", body: "", platforms: ["facebook", "instagram"], captions: {}, mediaIds: ["m3"], status: "scheduled", scheduledAt: day(1, 14, 0), createdAt: day(0), author: "ليلى حسن" },
  { id: "p4", title: "ملخص نهائي كأس البطولة", body: "", platforms: ["instagram", "facebook", "x"], captions: {}, mediaIds: ["m4"], status: "scheduled", scheduledAt: day(3, 21, 0), createdAt: day(0), author: "عمر سعيد" },
  { id: "p5", title: "افتتاح معرض الكتاب الدولي", body: "", platforms: ["facebook", "telegram"], captions: {}, mediaIds: ["m5"], status: "draft", scheduledAt: null, createdAt: day(0), author: "سارة خليل" },
  { id: "p6", title: "حوار خاص مع وزير الاقتصاد", body: "", platforms: ["facebook", "instagram", "x", "telegram"], captions: {}, mediaIds: ["m6"], status: "scheduled", scheduledAt: day(6, 20, 0), createdAt: day(-2), author: "أحمد يوسف" },
  { id: "p7", title: "الذكاء الاصطناعي يغيّر غرف الأخبار", body: "", platforms: ["x"], captions: {}, mediaIds: ["m7"], status: "scheduled", scheduledAt: day(10, 11, 0), createdAt: day(-2), author: "ليلى حسن" },
  { id: "p8", title: "جولة في المدينة ليلاً", body: "", platforms: ["instagram"], captions: {}, mediaIds: ["m8"], status: "scheduled", scheduledAt: day(-3, 19, 0), createdAt: day(-5), author: "عمر سعيد" },
];

// Example records showing how the history screen will look once real
// publishing exists. They are labelled as sample data in the UI.
export const sampleLogs: PublishLog[] = [
  { id: "l1", postTitle: "جولة في المدينة ليلاً", platform: "instagram", status: "success", at: day(-3, 19, 1), message: "تم النشر بنجاح" },
  { id: "l2", postTitle: "نتائج الانتخابات البلدية", platform: "facebook", status: "success", at: day(-4, 12, 0), message: "تم النشر بنجاح" },
  { id: "l3", postTitle: "نتائج الانتخابات البلدية", platform: "x", status: "failed", at: day(-4, 12, 0), message: "تجاوز النص الحد المسموح (280 حرفاً)" },
  { id: "l4", postTitle: "أسعار النفط اليوم", platform: "telegram", status: "success", at: day(-5, 8, 30), message: "تم النشر بنجاح" },
  { id: "l5", postTitle: "أسعار النفط اليوم", platform: "instagram", status: "failed", at: day(-5, 8, 30), message: "إنستغرام يتطلب صورة أو فيديو مرفقاً" },
  { id: "l6", postTitle: "افتتاح المترو الجديد", platform: "facebook", status: "success", at: day(-6, 16, 0), message: "تم النشر بنجاح" },
  { id: "l7", postTitle: "افتتاح المترو الجديد", platform: "x", status: "success", at: day(-6, 16, 0), message: "تم النشر بنجاح" },
  { id: "l8", postTitle: "تحديث حالة الطرق", platform: "telegram", status: "failed", at: day(-7, 7, 0), message: "انتهت صلاحية رمز الوصول للحساب" },
];

export const sampleActivity: ActivityItem[] = [
  { id: "r1", text: "سارة خليل جدولت «انطلاق أعمال القمة الاقتصادية العربية»", at: day(0, 9, 12), kind: "schedule" },
  { id: "r2", text: "ليلى حسن رفعت فيديو «تقرير-الطقس.mp4»", at: day(0, 8, 40), kind: "media" },
  { id: "r3", text: "عمر سعيد أنشأ مسودة «ملخص نهائي كأس البطولة»", at: day(-1, 22, 5), kind: "draft" },
  { id: "r4", text: "فشل نشر «نتائج الانتخابات البلدية» على إكس (مثال)", at: day(-4, 12, 0), kind: "failed" },
  { id: "r5", text: "أحمد يوسف عدّل منشور «حوار خاص مع وزير الاقتصاد»", at: day(-2, 15, 20), kind: "draft" },
];

export const sampleEngagement = [
  { d: "السبت", reach: 42000, eng: 3100 },
  { d: "الأحد", reach: 51000, eng: 3900 },
  { d: "الاثنين", reach: 47000, eng: 3400 },
  { d: "الثلاثاء", reach: 63000, eng: 5200 },
  { d: "الأربعاء", reach: 58000, eng: 4700 },
  { d: "الخميس", reach: 71000, eng: 6100 },
  { d: "الجمعة", reach: 66000, eng: 5600 },
];

export const samplePlatformShare = [
  { platform: "facebook" as const, reach: 148000 },
  { platform: "instagram" as const, reach: 96000 },
  { platform: "x" as const, reach: 74000 },
  { platform: "telegram" as const, reach: 52000 },
];
