// Data access layer. Every screen reads and writes through these functions,
// using the browser Supabase client (RLS: signed-in team members only).
import { supabase } from "@/integrations/supabase/client";
import { sanitizeHtml } from "./sanitize";
import type { ActivityItem, ActivityKind, MediaAsset, PlatformId, Post, PostStatus, SocialAccount } from "./types";

const BUCKET = "media";

async function currentUser() {
  const { data } = await supabase.auth.getUser();
  const u = data.user;
  if (!u) throw new Error("يجب تسجيل الدخول.");
  const meta = u.user_metadata as Record<string, unknown>;
  const name = (typeof meta["full_name"] === "string" && meta["full_name"]) || (typeof meta["name"] === "string" && meta["name"]) || u.email || "مستخدم";
  return { id: u.id, name: String(name) };
}

const DENIED = "ليست لديك صلاحية لهذه العملية، أو أن العنصر لم يعد موجوداً.";

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (res.error) {
    // PGRST116 = zero rows after RLS filtering; 42501 = policy violation.
    if (res.error.code === "PGRST116" || res.error.code === "42501" || /row-level security/i.test(res.error.message)) throw new Error(DENIED);
    throw new Error(res.error.message);
  }
  if (res.data === null) throw new Error("لا توجد بيانات.");
  return res.data as NonNullable<T>;
}

async function log(kind: ActivityKind, text: string, postId: string | null = null) {
  const u = await currentUser();
  // actor_name is stamped by a database trigger from the signed-in user; actor_id must match auth.uid() under RLS.
  await supabase.from("activity_log").insert({ kind, text, post_id: postId, actor_id: u.id });
}

type PostRow = { id: string; title: string; body: string; platforms: string[]; captions: unknown; media_ids: string[]; status: string; scheduled_at: string | null; created_at: string; author_name: string };
const toPost = (r: PostRow): Post => ({
  id: r.id, title: r.title, body: r.body, platforms: r.platforms as PlatformId[],
  captions: (r.captions ?? {}) as Post["captions"], mediaIds: r.media_ids, status: r.status as PostStatus,
  scheduledAt: r.scheduled_at, createdAt: r.created_at, author: r.author_name,
});

export interface PostInput {
  title: string;
  body: string;
  platforms: PlatformId[];
  captions: Partial<Record<PlatformId, string>>;
  mediaIds: string[];
  status: "draft" | "scheduled" | "ready";
  scheduledAt: string | null;
}

export const repository = {
  async listPosts(): Promise<Post[]> {
    const rows = check(await supabase.from("posts").select("*").order("created_at", { ascending: false }));
    return rows.map(toPost);
  },

  async createPost(input: PostInput): Promise<Post> {
    const row = check(await supabase.from("posts").insert({
      title: input.title, body: sanitizeHtml(input.body), platforms: input.platforms, captions: input.captions,
      media_ids: input.mediaIds, status: input.status, scheduled_at: input.scheduledAt,
    }).select("*").single());
    const label = input.title || "منشور بدون عنوان";
    await log(input.status === "draft" ? "draft" : input.status === "scheduled" ? "schedule" : "ready",
      input.status === "draft" ? `حفظ مسودة: ${label}` : input.status === "scheduled" ? `جدولة منشور: ${label}` : `منشور جاهز للنشر الفوري: ${label}`, row.id);
    return toPost(row);
  },

  async updatePost(id: string, input: PostInput): Promise<Post> {
    const row = check(await supabase.from("posts").update({
      title: input.title, body: sanitizeHtml(input.body), platforms: input.platforms, captions: input.captions,
      media_ids: input.mediaIds, status: input.status, scheduled_at: input.scheduledAt, updated_at: new Date().toISOString(),
    }).eq("id", id).select("*").single());
    await log(input.status === "scheduled" ? "schedule" : input.status === "ready" ? "ready" : "draft", `تعديل منشور: ${input.title || "منشور بدون عنوان"}`, id);
    return toPost(row);
  },

  async reschedulePost(id: string, title: string, scheduledAt: string) {
    check(await supabase.from("posts").update({ scheduled_at: scheduledAt, status: "scheduled", updated_at: new Date().toISOString() }).eq("id", id).select("id").single());
    await log("schedule", `تغيير موعد: ${title || "منشور"}`, id);
  },

  async setPostStatus(id: string, title: string, status: "draft" | "ready") {
    check(await supabase.from("posts").update({ status, ...(status === "draft" ? { scheduled_at: null } : {}), updated_at: new Date().toISOString() }).eq("id", id).select("id").single());
    await log(status === "draft" ? "draft" : "ready", status === "draft" ? `إعادة إلى المسودات: ${title}` : `تحديد كجاهز: ${title}`, id);
  },

  async deletePost(id: string, title: string) {
    check(await supabase.from("posts").delete().eq("id", id).select("id").single());
    await log("delete", `حذف منشور: ${title || "بدون عنوان"}`);
  },

  async listAccounts(): Promise<SocialAccount[]> {
    const rows = check(await supabase.from("social_accounts").select("*").order("platform"));
    const order: PlatformId[] = ["facebook", "instagram", "x", "telegram"];
    return rows
      .map((r) => ({ id: r.id, platform: r.platform as PlatformId, displayName: r.display_name, handle: r.handle, connection: r.connection as SocialAccount["connection"], notes: r.notes }))
      .sort((a, b) => order.indexOf(a.platform) - order.indexOf(b.platform));
  },

  async updateAccount(id: string, patch: { displayName: string; handle: string; notes: string }, platformName: string) {
    check(await supabase.from("social_accounts").update({ display_name: patch.displayName, handle: patch.handle, notes: patch.notes, updated_at: new Date().toISOString() }).eq("id", id).select("id").single());
    await log("account", `تحديث بيانات حساب ${platformName}`);
  },

  async listMedia(): Promise<MediaAsset[]> {
    const rows = check(await supabase.from("media_assets").select("*").order("created_at", { ascending: false }));
    if (rows.length === 0) return [];
    const signed = check(await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.storage_path), 60 * 60 * 6));
    const urls = new Map(signed.map((s) => [s.path, s.signedUrl]));
    return rows.map((r) => ({ id: r.id, kind: r.kind as MediaAsset["kind"], name: r.name, storagePath: r.storage_path, url: urls.get(r.storage_path) ?? "", sizeKb: r.size_kb, createdAt: r.created_at }));
  },

  async uploadMedia(files: File[]): Promise<string[]> {
    const u = await currentUser();
    const ids: string[] = [];
    for (const f of files) {
      const kind = f.type.startsWith("video/") ? "video" : "image";
      const ext = f.name.includes(".") ? f.name.split(".").pop() : kind === "video" ? "mp4" : "jpg";
      const path = `${u.id}/${crypto.randomUUID()}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(path, f, { contentType: f.type });
      if (up.error) throw new Error(`تعذّر رفع ${f.name}: ${up.error.message}`);
      const res = await supabase.from("media_assets").insert({ kind, name: f.name, storage_path: path, size_kb: Math.max(1, Math.round(f.size / 1024)) }).select("id").single();
      // Don't leave an orphaned file in storage when its record can't be saved.
      if (res.error) await supabase.storage.from(BUCKET).remove([path]);
      ids.push(check(res).id);
    }
    if (files.length) await log("media", files.length === 1 ? `رفع ملف: ${files[0]?.name ?? ""}` : `رفع ${files.length} ملفات وسائط`);
    return ids;
  },

  async deleteMedia(asset: MediaAsset) {
    const removed = await supabase.storage.from(BUCKET).remove([asset.storagePath]);
    if (removed.error) throw new Error(removed.error.message);
    check(await supabase.from("media_assets").delete().eq("id", asset.id).select("id").single());
    await log("delete", `حذف ملف: ${asset.name}`);
  },

  async listActivity(): Promise<ActivityItem[]> {
    const rows = check(await supabase.from("activity_log").select("*").order("created_at", { ascending: false }).limit(500));
    return rows.map((r) => ({ id: r.id, text: r.text, at: r.created_at, kind: r.kind as ActivityKind, actor: r.actor_name, postId: r.post_id }));
  },
};

export const queryKeys = {
  posts: ["posts"] as const,
  accounts: ["accounts"] as const,
  media: ["media"] as const,
  activity: ["activity"] as const,
};
