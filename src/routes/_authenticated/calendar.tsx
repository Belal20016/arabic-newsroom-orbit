import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { PostDetailDialog } from "@/components/app/PostDetailDialog";
import { StatusBadge } from "@/components/app/StatusBadge";
import { fmtTime } from "@/lib/format";
import { postsQuery } from "@/lib/queries";
import { repository } from "@/lib/repository";
import { addDays, isOverdue, rescheduleError, sameDay, startOfDay, startOfWeek, toLocalInput } from "@/lib/schedule";
import type { Post } from "@/lib/types";
import { cn } from "@/lib/utils";

type View = "day" | "week" | "month";
type Search = { view?: View; d?: string };

export const Route = createFileRoute("/_authenticated/calendar")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const out: Search = {};
    const v = s["view"];
    if (v === "day" || v === "week" || v === "month") out.view = v;
    if (typeof s["d"] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s["d"])) out.d = s["d"];
    return out;
  },
  head: () => ({
    meta: [
      { title: "تقويم النشر | ARABI365 STUDIO" },
      { name: "description", content: "عرض يومي وأسبوعي وشهري للمنشورات المجدولة." },
      { property: "og:title", content: "تقويم النشر | ARABI365 STUDIO" },
      { property: "og:description", content: "عرض يومي وأسبوعي وشهري للمنشورات المجدولة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(postsQuery),
  component: CalendarPage,
});

const VIEWS: { id: View; label: string }[] = [{ id: "day", label: "يومي" }, { id: "week", label: "أسبوعي" }, { id: "month", label: "شهري" }];
const WEEKDAYS = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
const pad = (n: number) => String(n).padStart(2, "0");
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y ?? 2000, (m ?? 1) - 1, d ?? 1); };

function CalendarPage() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const view: View = search.view ?? "week";
  // "Today" depends on the device clock, so it is set after hydration.
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(startOfDay(new Date())), []);
  const anchor = search.d ? fromKey(search.d) : today;
  const go = (patch: Search) => navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  const [open, setOpen] = useState<Post | null>(null);
  const [when, setWhen] = useState("");
  useEffect(() => setWhen(open?.scheduledAt ? toLocalInput(open.scheduledAt) : ""), [open]);
  const qc = useQueryClient();
  const reschedule = useMutation({
    mutationFn: ({ p, local }: { p: Post; local: string }) => repository.reschedulePost(p.id, p.title, new Date(local).toISOString()),
    onSuccess: async () => { await Promise.all(["posts", "activity"].map((k) => qc.invalidateQueries({ queryKey: [k] }))); setOpen(null); toast.success("تم تغيير الموعد."); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر تغيير الموعد."),
  });

  const scheduled = posts.filter((p) => p.scheduledAt && p.status !== "draft");
  const on = (d: Date) => scheduled.filter((p) => sameDay(new Date(p.scheduledAt as string), d)).sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));
  const overdueCount = scheduled.filter((p) => isOverdue(p)).length;

  if (!anchor) return <PageHeader title="تقويم النشر" description="جارٍ التحميل…" />;

  const step = (dir: 1 | -1) => {
    const n = view === "day" ? addDays(anchor, dir) : view === "week" ? addDays(anchor, 7 * dir) : new Date(anchor.getFullYear(), anchor.getMonth() + dir, 1);
    go({ d: toKey(n) });
  };
  const title = view === "month"
    ? anchor.toLocaleDateString("ar-EG", { month: "long", year: "numeric" })
    : view === "week"
      ? `${startOfWeek(anchor).toLocaleDateString("ar-EG", { day: "numeric", month: "short" })} – ${addDays(startOfWeek(anchor), 6).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" })}`
      : anchor.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const Chip = ({ p, full }: { p: Post; full?: boolean }) => (
    <button onClick={() => setOpen(p)} className={cn("w-full min-w-0 rounded-md border px-2 py-1 text-start text-xs", isOverdue(p) ? "border-destructive/50 bg-destructive/10" : "border-primary/30 bg-primary/10 hover:bg-primary/20")}>
      <span className="flex items-center gap-1">
        <span dir="ltr" className="shrink-0 font-semibold">{fmtTime(p.scheduledAt as string)}</span>
        {full && <span className="flex shrink-0 gap-0.5">{p.platforms.map((x) => <PlatformIcon key={x} platform={x} size="sm" />)}</span>}
      </span>
      <span className="block truncate">{p.title || "منشور بدون عنوان"}</span>
      {full && <span className="mt-1 block"><StatusBadge status={p.status} overdue={isOverdue(p)} /></span>}
    </button>
  );

  return (
    <>
      <PageHeader title="تقويم النشر" description="المواعيد معروضة بتوقيت جهازك. اضغط على أي منشور لفتحه أو تغيير موعده." />
      {overdueCount > 0 && <p className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{overdueCount} منشور فات موعده دون نشر (النشر الفعلي غير مربوط بعد). افتحه وحدّد موعداً جديداً.</p>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="السابق" onClick={() => step(-1)}><ChevronRight className="size-4" /></Button>
          <Button variant="secondary" size="sm" onClick={() => today && go({ d: toKey(today) })}>اليوم</Button>
          <Button variant="ghost" size="icon" aria-label="التالي" onClick={() => step(1)}><ChevronLeft className="size-4" /></Button>
          <h2 className="ms-2 font-semibold">{title}</h2>
        </div>
        <div className="flex rounded-lg border border-border p-0.5">
          {VIEWS.map((v) => <button key={v.id} aria-pressed={view === v.id} onClick={() => go({ view: v.id })} className={cn("rounded-md px-3 py-1 text-sm", view === v.id ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>{v.label}</button>)}
        </div>
      </div>

      {view === "day" && (
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          {on(anchor).length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">لا منشورات مجدولة في هذا اليوم.</p> : on(anchor).map((p) => <Chip key={p.id} p={p} full />)}
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-2 md:grid-cols-7">
          {Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(anchor), i)).map((d) => (
            <div key={d.toISOString()} className={cn("min-h-32 rounded-xl border bg-card p-2", today && sameDay(d, today) ? "border-primary" : "border-border")}>
              <button onClick={() => go({ view: "day", d: toKey(d) })} className="mb-2 text-xs font-semibold text-muted-foreground hover:text-foreground">{WEEKDAYS[(d.getDay() + 1) % 7]} {d.getDate()}</button>
              <div className="space-y-1">{on(d).map((p) => <Chip key={p.id} p={p} />)}</div>
            </div>
          ))}
        </div>
      )}

      {view === "month" && (() => {
        const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
        const start = startOfWeek(first);
        return (
          <div className="overflow-x-auto">
            <div className="grid min-w-[640px] grid-cols-7 gap-1">
              {WEEKDAYS.map((w) => <div key={w} className="p-1 text-center text-xs text-muted-foreground">{w}</div>)}
              {Array.from({ length: 42 }, (_, i) => addDays(start, i)).map((d) => {
                const items = on(d);
                return (
                  <div key={d.toISOString()} className={cn("min-h-24 rounded-lg border bg-card p-1", d.getMonth() !== anchor.getMonth() && "opacity-40", today && sameDay(d, today) ? "border-primary" : "border-border")}>
                    <button onClick={() => go({ view: "day", d: toKey(d) })} className="mb-1 text-xs font-semibold text-muted-foreground hover:text-foreground">{d.getDate()}</button>
                    <div className="space-y-1">
                      {items.slice(0, 2).map((p) => <Chip key={p.id} p={p} />)}
                      {items.length > 2 && <button onClick={() => go({ view: "day", d: toKey(d) })} className="text-xs text-primary">+{items.length - 2} أخرى</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      <PostDetailDialog post={open} onClose={() => setOpen(null)}>
        {open && (
          <form className="flex w-full flex-wrap items-end gap-2 border-t border-border pt-3" onSubmit={(e) => {
            e.preventDefault();
            const err = rescheduleError(when);
            if (err) { toast.error(err); return; }
            reschedule.mutate({ p: open, local: when });
          }}>
            <label className="min-w-0 flex-1 text-sm">
              <span className="mb-1 block text-muted-foreground">موعد جديد</span>
              <Input type="datetime-local" dir="ltr" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="موعد جديد" />
            </label>
            <Button type="submit" variant="secondary" disabled={reschedule.isPending}>{reschedule.isPending ? "جارٍ الحفظ…" : "تغيير الموعد"}</Button>
          </form>
        )}
      </PostDetailDialog>
    </>
  );
}
