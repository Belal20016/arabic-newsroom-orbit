import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "التحليلات | ARABI365 STUDIO" },
      { name: "description", content: "التحليلات" },
      { property: "og:title", content: "التحليلات | ARABI365 STUDIO" },
      { property: "og:description", content: "التحليلات" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_analytics,
});

function P_analytics() {
  return (
    <>
      <PageHeader title="التحليلات" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
