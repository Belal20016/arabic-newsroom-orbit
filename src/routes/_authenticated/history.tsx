import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { FileText, Pencil, Search, Trash2, Undo2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { PostDetailDialog } from "@/components/app/PostDetailDialog";
import { StatusBadge } from "@/components/app/StatusBadge";
import { fmtDateTime } from "@/lib/format";
import { PLATFORM_IDS, PLATFORMS, STATUS_LABEL } from "@/lib/platforms";
import { postsQuery } from "@/lib/queries";
import { repository } from "@/lib/repository";
import { isOverdue } from "@/lib/schedule";
import { htmlToText } from "@/lib/composer";
import type { Post } from "@/lib/types";
import { cn } from "@/lib/utils";

type Search = { q?: string; status?: string; platform?: string };

export const Route = createFileRoute("/_authenticated/history")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    if (typeof s["q"] === "string" && s["q"]) out.q = s["q"];
    if (typeof s["status"] === "string" && s["status"]) out.status = s["status"];
    if (typeof s["platform"] === "string" && s["platform"]) out.platform = s["platform"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "سجل النشر | ARABI365 STUDIO" },
      { name: "description", content: "كل المنشورات مع البحث والتصفية والتعديل." },
      { property: "og:title", content: "سجل النشر | ARABI365 STUDIO" },
      { property: "og:description", content: "كل المنشورات مع البحث والتصفية والتعديل." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(postsQuery),
  component: History,
});

const STATUSES = ["draft", "scheduled", "ready", "published", "failed"] as const;

function History() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const set = (patch: Partial<Search>) => navigate({ to: ".", search: (prev) => { const n = { ...prev, ...patch }; for (const k of Object.keys(n) as (keyof Search)[]) if (!n[k]) delete n[k]; return n; }, replace: true });
  const [open, setOpen] = useState<Post | null>(null);
  const [toDelete, setToDelete] = useState<Post | null>(null);
  const qc = useQueryClient();
  const refresh = () => Promise.all(["posts", "activity"].map((k) => qc.invalidateQueries({ queryKey: [k] })));

  const toDraft = useMutation({
    mutationFn: (p: Post) => repository.setPostStatus(p.id, p.title, "draft"),
    onSuccess: async () => { await refresh(); setOpen(null); toast.success("أُعيد المنشور إلى المسودات."); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّرت العملية."),
  });
  const del = useMutation({
    mutationFn: (p: Post) => repository.deletePost(p.id, p.title),
    onSuccess: async () => { await refresh(); setToDelete(null); setOpen(null); toast.success("حُذف المنشور."); },
    onError: (e) => { setToDelete(null); toast.error(e instanceof Error ? e.message : "تعذّر الحذف."); },
  });

  const q = (search.q ?? "").trim().toLowerCase();
  const list = posts.filter((p) =>
    (!search.status || p.status === search.status) &&
    (!search.platform || p.platforms.includes(search.platform as Post["platforms"][number])) &&
    (!q || [p.title, htmlToText(p.body), ...Object.values(p.captions)].join(" ").toLowerCase().includes(q)));

  return (
    <>
      <PageHeader title="سجل النشر" description="كل المنشورات المحفوظة: ابحث، صفِّ، افتح، عدّل أو احذف." />
      <div className="mb-4 grid gap-3 rounded-xl border border-border bg-card p-4 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="بحث" placeholder="ابحث في العناوين والنصوص…" className="pr-9" value={search.q ?? ""} onChange={(e) => set({ q: e.target.value })} />
        </div>
        <select aria-label="الحالة" value={search.status ?? ""} onChange={(e) => set({ status: e.target.value })} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">كل الحالات</option>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <select aria-label="المنصة" value={search.platform ?? ""} onChange={(e) => set({ platform: e.target.value })} className="h-9 rounded-md border border-input bg-background px-3 text-sm">
          <option value="">كل المنصات</option>
          {PLATFORM_IDS.map((p) => <option key={p} value={p}>{PLATFORMS[p].name}</option>)}
        </select>
      </div>

      <p className="mb-3 text-sm text-muted-foreground">{list.length} من {posts.length} منشور</p>
      {list.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          <FileText className="mx-auto mb-2 size-6" />
          {posts.length === 0 ? <>لا توجد منشورات بعد. <Link to="/compose" className="text-primary underline">أنشئ أول منشور</Link></> : "لا توجد نتائج مطابقة."}
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {list.map((p) => (
            <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4 hover:bg-accent/30">
              <button className="min-w-0 text-start" onClick={() => setOpen(p)}>
                <p className="truncate font-medium">{p.title || "منشور بدون عنوان"}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <StatusBadge status={p.status} overdue={isOverdue(p)} />
                  <span className="flex gap-1">{p.platforms.map((x) => <PlatformIcon key={x} platform={x} size="sm" />)}</span>
                  <span>{p.author}</span>
                  <span>{p.scheduledAt ? fmtDateTime(p.scheduledAt) : fmtDateTime(p.createdAt)}</span>
                </div>
              </button>
              <div className="flex shrink-0 gap-1">
                <Button asChild variant="ghost" size="icon" aria-label="تعديل"><Link to="/compose" search={{ edit: p.id }}><Pencil className="size-4" /></Link></Button>
                {p.status !== "draft" && <Button variant="ghost" size="icon" aria-label="إرجاع إلى المسودات" disabled={toDraft.isPending} onClick={() => toDraft.mutate(p)}><Undo2 className="size-4" /></Button>}
                <Button variant="ghost" size="icon" aria-label="حذف" className="text-destructive" onClick={() => setToDelete(p)}><Trash2 className="size-4" /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <PostDetailDialog post={open} onClose={() => setOpen(null)}>
        {open && open.status !== "draft" && <Button variant="secondary" disabled={toDraft.isPending} onClick={() => toDraft.mutate(open)}><Undo2 className="size-4" /> إرجاع إلى المسودات</Button>}
        {open && <Button variant="secondary" className={cn("text-destructive")} onClick={() => setToDelete(open)}><Trash2 className="size-4" /> حذف</Button>}
      </PostDetailDialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف المنشور؟</AlertDialogTitle>
            <AlertDialogDescription>سيُحذف «{toDelete?.title || "منشور بدون عنوان"}» نهائياً. لا يمكن التراجع.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction disabled={del.isPending} onClick={(e) => { e.preventDefault(); if (toDelete) del.mutate(toDelete); }} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
