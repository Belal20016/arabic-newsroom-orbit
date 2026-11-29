import { queryOptions } from "@tanstack/react-query";
import { queryKeys, repository } from "./repository";

export const postsQuery = queryOptions({ queryKey: queryKeys.posts, queryFn: repository.listPosts });
export const accountsQuery = queryOptions({ queryKey: queryKeys.accounts, queryFn: repository.listAccounts });
export const mediaQuery = queryOptions({ queryKey: queryKeys.media, queryFn: repository.listMedia, staleTime: 1000 * 60 * 30 });
export const activityQuery = queryOptions({ queryKey: queryKeys.activity, queryFn: repository.listActivity });
