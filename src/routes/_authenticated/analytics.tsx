import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, FileText, Layers } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/app/PageHeader";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { StatCard } from "@/components/app/StatCard";
import { fmtNum } from "@/lib/format";
import { PLATFORM_IDS, PLATFORMS, STATUS_LABEL } from "@/lib/platforms";
import { postsQuery } from "@/lib/queries";
import { analyticsSummary, type Period } from "@/lib/analytics";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "التحليلات | ARABI365 STUDIO" },
      { name: "description", content: "أرقام المنشورات حسب الحالة والمنصة والكاتب والفترة." },
      { property: "og:title", content: "التحليلات | ARABI365 STUDIO" },
      { property: "og:description", content: "أرقام المنشورات حسب الحالة والمنصة والكاتب والفترة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(postsQuery),
  component: Analytics,
});

const PERIODS: { id: Period; label: string }[] = [{ id: "7", label: "آخر 7 أيام" }, { id: "30", label: "آخر 30 يوماً" }, { id: "90", label: "آخر 90 يوماً" }, { id: "all", label: "كل الوقت" }];

function Bars({ title, rows }: { title: string; rows: { key: string; label: React.ReactNode; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">لا بيانات في هذه الفترة.</p> : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_2.5rem] items-center gap-3 text-sm">
              <span className="flex min-w-0 items-center gap-2 truncate">{r.label}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-gradient-primary" style={{ width: `${(r.value / max) * 100}%` }} /></span>
              <span className="text-end font-semibold">{fmtNum(r.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Analytics() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const [period, setPeriod] = useState<Period>("30");
  const s = analyticsSummary(posts, period);
  return (
    <>
      <PageHeader title="التحليلات" description="أرقام من منشورات الفريق فقط. لا تُعرض مشاهدات أو تفاعل لأن الحسابات غير مربوطة بالمنصات بعد." />
      <div className="mb-4 flex flex-wrap gap-2">
        {PERIODS.map((p) => <button key={p.id} aria-pressed={period === p.id} onClick={() => setPeriod(p.id)} className={cn("rounded-full border px-3 py-1.5 text-sm", period === p.id ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>{p.label}</button>)}
      </div>
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="إجمالي المنشورات" value={fmtNum(s.total)} icon={Layers} hint="حسب تاريخ الإنشاء" />
        <StatCard label="مجدولة" value={fmtNum(s.byStatus.scheduled)} icon={CalendarClock} />
        <StatCard label="جاهزة للنشر" value={fmtNum(s.byStatus.ready)} icon={CheckCircle2} />
        <StatCard label="مسودات" value={fmtNum(s.byStatus.draft)} icon={FileText} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Bars title="حسب الحالة" rows={(Object.keys(STATUS_LABEL) as (keyof typeof STATUS_LABEL)[]).map((k) => ({ key: k, label: STATUS_LABEL[k], value: s.byStatus[k] }))} />
        <Bars title="حسب المنصة" rows={PLATFORM_IDS.map((p) => ({ key: p, label: <><PlatformIcon platform={p} size="sm" /> {PLATFORMS[p].name}</>, value: s.byPlatform[p] }))} />
        <Bars title="حسب الكاتب" rows={s.byAuthor.map((a) => ({ key: a.author, label: a.author, value: a.count }))} />
        <Bars title="حسب اليوم (آخر 14 يوماً في الفترة)" rows={s.byDay.map((d) => ({ key: d.day, label: <span dir="ltr">{d.day}</span>, value: d.count }))} />
      </div>
    </>
  );
}
