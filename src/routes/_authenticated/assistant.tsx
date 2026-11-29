import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "مساعد الكتابة | ARABI365 STUDIO" },
      { name: "description", content: "مساعد الكتابة" },
      { property: "og:title", content: "مساعد الكتابة | ARABI365 STUDIO" },
      { property: "og:description", content: "مساعد الكتابة" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_assistant,
});

function P_assistant() {
  return (
    <>
      <PageHeader title="مساعد الكتابة" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
