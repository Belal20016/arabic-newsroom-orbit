import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { AlertTriangle, CalendarClock, CheckCircle2, FileText, ImageIcon, PenSquare, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { Logo } from "@/components/app/Logo";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { StatCard } from "@/components/app/StatCard";
import { accountsQuery, activityQuery, mediaQuery, postsQuery } from "@/lib/queries";
import { fmtDateTime } from "@/lib/format";
import { PLATFORMS } from "@/lib/platforms";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "لوحة التحكم | ARABI365 STUDIO" },
      { name: "description", content: "نظرة عامة على المنشورات المجدولة والنشاط الأخير." },
      { property: "og:title", content: "لوحة التحكم | ARABI365 STUDIO" },
      { property: "og:description", content: "نظرة عامة على المنشورات المجدولة والنشاط الأخير." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(postsQuery),
      context.queryClient.ensureQueryData(activityQuery),
      context.queryClient.ensureQueryData(accountsQuery),
      context.queryClient.ensureQueryData(mediaQuery),
    ]),
  component: Dashboard,
});

const KIND_ICON = { draft: FileText, schedule: CalendarClock, media: ImageIcon, failed: AlertTriangle, success: CheckCircle2, ready: CheckCircle2, delete: AlertTriangle, account: Share2 };
const KIND_CLS = { draft: "text-muted-foreground", schedule: "text-primary", media: "text-chart-4", failed: "text-destructive", success: "text-success", ready: "text-primary", delete: "text-muted-foreground", account: "text-muted-foreground" };

function Dashboard() {
  const { data: posts } = useSuspenseQuery(postsQuery);
  const { data: activity } = useSuspenseQuery(activityQuery);
  const { data: accounts } = useSuspenseQuery(accountsQuery);
  const { data: media } = useSuspenseQuery(mediaQuery);
  const now = Date.now();
  const upcoming = posts
    .filter((p) => p.status === "scheduled" && p.scheduledAt && new Date(p.scheduledAt).getTime() >= now)
    .sort((a, b) => (a.scheduledAt ?? "").localeCompare(b.scheduledAt ?? ""));

  return (
    <>
      <div className="mb-6 flex items-center gap-4 rounded-2xl border border-border bg-card p-4 md:p-5">
        <Logo priority imgClassName="h-10 md:h-14" className="px-4 py-3" />
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-[0.3em] text-muted-foreground" dir="ltr">ARABI365 STUDIO</p>
          <p className="text-sm text-muted-foreground">منصة إدارة النشر والمحتوى</p>
        </div>
      </div>
      <PageHeader
        title="مرحباً بك في الاستوديو"
        description="نظرة عامة على المحتوى والجدولة في غرفة الأخبار."
        actions={
          <Button asChild>
            <Link to="/compose"><PenSquare className="size-4" /> منشور جديد</Link>
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="منشورات مجدولة" value={String(upcoming.length)} hint="خلال الأيام القادمة" icon={CalendarClock} />
        <StatCard label="مسودات" value={String(posts.filter((p) => p.status === "draft").length)} hint="بانتظار المراجعة" icon={FileText} />
        <StatCard label="ملفات الوسائط" value={String(media.length)} hint="صور وفيديوهات" icon={ImageIcon} />
        <StatCard label="حسابات متصلة" value={`${accounts.filter((a) => a.connection === "connected").length} / ${accounts.length}`} hint="الربط الرسمي لم يُفعّل بعد" icon={Share2} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">القادم في الجدول</h2>
            <Link to="/calendar" className="text-sm text-primary hover:underline">عرض التقويم</Link>
          </div>
          {upcoming.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">لا توجد منشورات مجدولة.</p>}
          <ul className="divide-y divide-border">
            {upcoming.slice(0, 5).map((p) => (
              <li key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.title}</p>
                  <p className="text-xs text-muted-foreground">{p.scheduledAt && fmtDateTime(p.scheduledAt)} · {p.author}</p>
                </div>
                <div className="flex -space-x-1 space-x-reverse">
                  {p.platforms.map((pl) => <PlatformIcon key={pl} platform={pl} size="sm" />)}
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold">النشاط الأخير</h2>
            <Link to="/history" className="text-sm text-primary hover:underline">السجل الكامل</Link>
          </div>
          <ul className="space-y-4">
            {activity.length === 0 && <li className="text-sm text-muted-foreground">لا يوجد نشاط بعد. ابدأ بإنشاء أول منشور.</li>}
            {activity.slice(0, 8).map((a) => {
              const Icon = KIND_ICON[a.kind];
              return (
                <li key={a.id} className="flex gap-3">
                  <Icon className={cn("mt-1 size-4 shrink-0", KIND_CLS[a.kind])} />
                  <div className="min-w-0">
                    <p className="text-sm">{a.text}</p>
                    <p className="text-xs text-muted-foreground">{fmtDateTime(a.at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className="mt-6 rounded-xl border border-border bg-card p-5">
        <h2 className="mb-4 font-semibold">حالة الحسابات</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {accounts.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-lg bg-muted/60 p-3">
              <PlatformIcon platform={a.platform} />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{PLATFORMS[a.platform].name}</p>
                <p className="text-xs text-muted-foreground">{a.connection === "connected" ? "متصل" : a.connection === "expired" ? "انتهت الصلاحية" : "غير متصل"}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
