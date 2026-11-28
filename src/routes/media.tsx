import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/media")({
  head: () => ({
    meta: [
      { title: "مكتبة الوسائط | ARABI365 STUDIO" },
      { name: "description", content: "مكتبة الوسائط" },
      { property: "og:title", content: "مكتبة الوسائط | ARABI365 STUDIO" },
      { property: "og:description", content: "مكتبة الوسائط" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_media,
});

function P_media() {
  return (
    <>
      <PageHeader title="مكتبة الوسائط" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
