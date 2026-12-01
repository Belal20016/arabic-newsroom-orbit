import { Link } from "@tanstack/react-router";
import { Pencil } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { StatusBadge } from "@/components/app/StatusBadge";
import { fmtDateTime } from "@/lib/format";
import { PLATFORMS } from "@/lib/platforms";
import { sanitizeHtml } from "@/lib/sanitize";
import type { Post } from "@/lib/types";

/** Read-only view of a post; the body HTML is sanitized before it is shown. */
export function PostDetailDialog({ post, onClose, children }: { post: Post | null; onClose: () => void; children?: ReactNode }) {
  return (
    <Dialog open={!!post} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        {post && (
          <>
            <DialogHeader><DialogTitle className="text-start leading-8">{post.title || "منشور بدون عنوان"}</DialogTitle></DialogHeader>
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <StatusBadge status={post.status} />
              {post.platforms.map((p) => <PlatformIcon key={p} platform={p} size="sm" />)}
              <span>· {post.author}</span>
              <span>· {post.scheduledAt ? `الموعد: ${fmtDateTime(post.scheduledAt)}` : `أُنشئ: ${fmtDateTime(post.createdAt)}`}</span>
            </div>
            {post.body && <div className="rounded-lg border border-border bg-background/40 p-4 leading-8 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-r-4 [&_blockquote]:border-primary/60 [&_blockquote]:pr-3 [&_h2]:text-xl [&_h2]:font-bold [&_ol]:list-decimal [&_ol]:pr-6 [&_ul]:list-disc [&_ul]:pr-6" dangerouslySetInnerHTML={{ __html: sanitizeHtml(post.body) }} />}
            <div className="space-y-3">
              {post.platforms.map((p) => (
                <div key={p} className="rounded-lg border border-border p-3">
                  <p className="mb-1 flex items-center gap-2 text-sm font-semibold"><PlatformIcon platform={p} size="sm" /> {PLATFORMS[p].name}</p>
                  <p className="whitespace-pre-wrap text-sm text-muted-foreground">{post.captions[p] || "—"}</p>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild><Link to="/compose" search={{ edit: post.id }}><Pencil className="size-4" /> تعديل</Link></Button>
              {children}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
