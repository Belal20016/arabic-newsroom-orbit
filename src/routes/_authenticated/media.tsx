import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Copy, Film, ImageIcon, Search, Trash2, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/app/PageHeader";
import { mediaQuery } from "@/lib/queries";
import { repository } from "@/lib/repository";
import { fmtDate } from "@/lib/format";
import type { MediaAsset } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/media")({
  head: () => ({
    meta: [
      { title: "مكتبة الوسائط | ARABI365 STUDIO" },
      { name: "description", content: "صور وفيديوهات غرفة الأخبار." },
      { property: "og:title", content: "مكتبة الوسائط | ARABI365 STUDIO" },
      { property: "og:description", content: "صور وفيديوهات غرفة الأخبار." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(mediaQuery),
  component: MediaPage,
});

const fmtSize = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

function MediaPage() {
  const { data: media } = useSuspenseQuery(mediaQuery);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"all" | "image" | "video">("all");
  const [q, setQ] = useState("");
  const [toDelete, setToDelete] = useState<MediaAsset | null>(null);
  const [drag, setDrag] = useState(false);

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["media"] }), qc.invalidateQueries({ queryKey: ["activity"] })]);
  const upload = useMutation({
    mutationFn: (files: File[]) => repository.uploadMedia(files),
    onSuccess: async (ids) => { await refresh(); toast.success(`تم رفع ${ids.length} ملف.`); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الرفع."),
  });
  const remove = useMutation({
    mutationFn: (a: MediaAsset) => repository.deleteMedia(a),
    onSuccess: async () => { await refresh(); toast.success("تم حذف الملف."); setToDelete(null); },
    onError: () => toast.error("تعذّر حذف الملف."),
  });

  const onFiles = (list: FileList | null) => {
    if (!list) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    const big = files.filter((f) => f.size > 50 * 1024 * 1024);
    if (big.length) toast.error("الحد الأقصى لحجم الملف 50 ميغابايت.");
    const ok = files.filter((f) => f.size <= 50 * 1024 * 1024);
    if (ok.length) upload.mutate(ok);
  };

  const shown = useMemo(() => media.filter((m) => (filter === "all" || m.kind === filter) && m.name.toLowerCase().includes(q.trim().toLowerCase())), [media, filter, q]);
  const totalMb = media.reduce((s, m) => s + m.sizeKb, 0) / 1024;

  return (
    <>
      <PageHeader title="مكتبة الوسائط" description={`${media.length} ملف · ${totalMb.toFixed(1)} ميغابايت`}
        actions={<Button asChild disabled={upload.isPending}><label className="cursor-pointer"><Upload className="size-4" />{upload.isPending ? "جارٍ الرفع…" : "رفع ملفات"}<input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} /></label></Button>} />

      <label onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); onFiles(e.dataTransfer.files); }}
        className={cn("mb-6 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-sm text-muted-foreground transition-colors", drag ? "border-primary bg-primary/10" : "border-border hover:bg-accent/40")}>
        <Upload className="size-6" /> اسحب الصور أو الفيديوهات هنا (حتى 50 ميغابايت للملف)
        <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
      </label>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2">
          {([["all", "الكل"], ["image", "صور"], ["video", "فيديو"]] as const).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} aria-pressed={filter === k} className={cn("rounded-full border px-3 py-1.5 text-sm", filter === k ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>{l}</button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="بحث بالاسم" className="pr-9" aria-label="بحث بالاسم" />
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">
          <ImageIcon className="mx-auto mb-2 size-8" />{media.length === 0 ? "المكتبة فارغة. ارفع أول ملف." : "لا توجد نتائج مطابقة."}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {shown.map((m) => (
            <figure key={m.id} className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="relative aspect-[4/3] bg-muted">
                {m.kind === "video" ? <video src={m.url} className="size-full object-cover" preload="none" controls /> : <img src={m.url} alt={m.name} loading="lazy" className="size-full object-cover" />}
                {m.kind === "video" && <Film className="pointer-events-none absolute right-2 top-2 size-4 drop-shadow" />}
              </div>
              <figcaption className="space-y-1 p-3">
                <p className="truncate text-sm font-medium" title={m.name}>{m.name}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span dir="ltr">{fmtSize(m.sizeKb)}</span><span>{fmtDate(m.createdAt)}</span>
                </div>
                <div className="flex gap-1 pt-1">
                  <Button size="sm" variant="ghost" className="h-7 flex-1 px-2 text-xs" onClick={() => { navigator.clipboard.writeText(m.name); toast.success("تم نسخ اسم الملف."); }}><Copy className="size-3.5" /> نسخ الاسم</Button>
                  <Button size="sm" variant="ghost" className="h-7 px-2 text-destructive" aria-label={`حذف ${m.name}`} onClick={() => setToDelete(m)}><Trash2 className="size-3.5" /></Button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف الملف؟</AlertDialogTitle>
            <AlertDialogDescription>سيُحذف «{toDelete?.name}» نهائياً من المكتبة.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); if (toDelete) remove.mutate(toDelete); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
