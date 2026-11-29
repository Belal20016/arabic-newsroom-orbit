// Domain types shared by the UI. They mirror the Lovable Cloud tables
// (posts, social_accounts, media_assets, activity_log).
export type PlatformId = "facebook" | "instagram" | "x" | "telegram";

/** "ready" = approved for immediate publishing, waiting for official API connection. */
export type PostStatus = "draft" | "scheduled" | "ready" | "published" | "failed";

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
  notes: string;
}

export interface MediaAsset {
  id: string;
  kind: "image" | "video";
  name: string;
  storagePath: string;
  url: string;
  sizeKb: number;
  createdAt: string;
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

export type ActivityKind = "draft" | "schedule" | "media" | "failed" | "success" | "ready" | "delete" | "account";

export interface ActivityItem {
  id: string;
  text: string;
  at: string;
  kind: ActivityKind;
  actor: string;
  postId: string | null;
}
