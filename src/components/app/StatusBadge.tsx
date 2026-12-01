import { STATUS_LABEL } from "@/lib/platforms";
import type { PostStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const CLS: Record<PostStatus, string> = {
  draft: "border-border text-muted-foreground",
  scheduled: "border-primary/40 bg-primary/10 text-primary",
  ready: "border-chart-4/40 bg-chart-4/10 text-chart-4",
  published: "border-success/40 bg-success/10 text-success",
  failed: "border-destructive/40 bg-destructive/10 text-destructive",
};

export function StatusBadge({ status, overdue }: { status: PostStatus; overdue?: boolean }) {
  if (overdue) return <span className="inline-flex shrink-0 items-center rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">فات موعده</span>;
  return <span className={cn("inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-xs font-medium", CLS[status])}>{STATUS_LABEL[status]}</span>;
}
