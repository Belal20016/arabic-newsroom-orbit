import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/calendar")({
  head: () => ({
    meta: [
      { title: "تقويم النشر | ARABI365 STUDIO" },
      { name: "description", content: "تقويم النشر" },
      { property: "og:title", content: "تقويم النشر | ARABI365 STUDIO" },
      { property: "og:description", content: "تقويم النشر" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_calendar,
});

function P_calendar() {
  return (
    <>
      <PageHeader title="تقويم النشر" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
