import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({
    meta: [
      { title: "سجل النشر | ARABI365 STUDIO" },
      { name: "description", content: "سجل النشر" },
      { property: "og:title", content: "سجل النشر | ARABI365 STUDIO" },
      { property: "og:description", content: "سجل النشر" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_history,
});

function P_history() {
  return (
    <>
      <PageHeader title="سجل النشر" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
