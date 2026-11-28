import { queryOptions } from "@tanstack/react-query";
import { queryKeys, repository } from "./repository";

export const postsQuery = queryOptions({ queryKey: queryKeys.posts, queryFn: repository.listPosts });
export const accountsQuery = queryOptions({ queryKey: queryKeys.accounts, queryFn: repository.listAccounts });
export const mediaQuery = queryOptions({ queryKey: queryKeys.media, queryFn: repository.listMedia });
export const logsQuery = queryOptions({ queryKey: queryKeys.logs, queryFn: repository.listLogs });
export const activityQuery = queryOptions({ queryKey: queryKeys.activity, queryFn: repository.listActivity });
