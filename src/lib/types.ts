// Domain types shared by the UI. They mirror the future Supabase tables
// (posts, post_targets, social_accounts, media_assets, publish_logs).
export type PlatformId = "facebook" | "instagram" | "x" | "telegram";

export type PostStatus = "draft" | "scheduled" | "published" | "failed";

export interface Platform {
  id: PlatformId;
  name: string;
  captionLimit: number;
}

export interface SocialAccount {
  id: string;
  platform: PlatformId;
  displayName: string;
  handle: string;
  /** Always "not_connected" until official OAuth is wired. */
  connection: "not_connected" | "connected" | "expired";
  followers: number | null;
}

export interface MediaAsset {
  id: string;
  kind: "image" | "video";
  name: string;
  url: string;
  sizeKb: number;
  createdAt: string;
  durationSec?: number;
}

export interface Post {
  id: string;
  title: string;
  body: string;
  platforms: PlatformId[];
  captions: Partial<Record<PlatformId, string>>;
  mediaIds: string[];
  status: PostStatus;
  scheduledAt: string | null;
  createdAt: string;
  author: string;
}

export interface PublishLog {
  id: string;
  postTitle: string;
  platform: PlatformId;
  status: "success" | "failed";
  at: string;
  message: string;
}

export interface ActivityItem {
  id: string;
  text: string;
  at: string;
  kind: "draft" | "schedule" | "media" | "failed" | "success";
}
