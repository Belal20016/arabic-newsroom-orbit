import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/app/PageHeader";

export const Route = createFileRoute("/accounts")({
  head: () => ({
    meta: [
      { title: "الحسابات | ARABI365 STUDIO" },
      { name: "description", content: "الحسابات" },
      { property: "og:title", content: "الحسابات | ARABI365 STUDIO" },
      { property: "og:description", content: "الحسابات" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: P_accounts,
});

function P_accounts() {
  return (
    <>
      <PageHeader title="الحسابات" description="هذه الصفحة قيد الإنشاء." />
      <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center text-muted-foreground">قريباً</div>
    </>
  );
}
