// Data access layer. Every screen reads through these functions so the
// sample-data implementation can later be swapped for Supabase queries
// (and server functions calling official platform APIs) without UI changes.
import { sampleAccounts, sampleActivity, sampleLogs, sampleMedia, samplePosts } from "./sample-data";
import type { Post } from "./types";

export const repository = {
  listPosts: async (): Promise<Post[]> => samplePosts,
  listAccounts: async () => sampleAccounts,
  listMedia: async () => sampleMedia,
  listLogs: async () => sampleLogs,
  listActivity: async () => sampleActivity,
};

export const queryKeys = {
  posts: ["posts"] as const,
  accounts: ["accounts"] as const,
  media: ["media"] as const,
  logs: ["logs"] as const,
  activity: ["activity"] as const,
};
