import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Info, Pencil, PlugZap } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { accountsQuery, postsQuery } from "@/lib/queries";
import { repository } from "@/lib/repository";
import { PLATFORMS } from "@/lib/platforms";
import type { SocialAccount } from "@/lib/types";

export const Route = createFileRoute("/_authenticated/accounts")({
  head: () => ({
    meta: [
      { title: "الحسابات | ARABI365 STUDIO" },
      { name: "description", content: "حسابات عربي 365 على منصات التواصل وحالة ربطها." },
      { property: "og:title", content: "الحسابات | ARABI365 STUDIO" },
      { property: "og:description", content: "حسابات عربي 365 على منصات التواصل وحالة ربطها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(accountsQuery), context.queryClient.ensureQueryData(postsQuery)]),
  component: AccountsPage,
});

const CONN = { not_connected: "غير متصل", connected: "متصل", expired: "انتهت الصلاحية" } as const;
const API_NOTE: Record<SocialAccount["platform"], string> = {
  facebook: "يتطلب تطبيق Meta للمطورين وصلاحية إدارة الصفحة.",
  instagram: "يتطلب حساب إنستغرام احترافي مرتبطاً بصفحة فيسبوك عبر Meta.",
  x: "يتطلب اشتراكاً في واجهة X الرسمية للمطورين.",
  telegram: "يتطلب إنشاء بوت عبر BotFather وإضافته مشرفاً في القناة.",
};

function AccountsPage() {
  const { data: accounts } = useSuspenseQuery(accountsQuery);
  const { data: posts } = useSuspenseQuery(postsQuery);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<SocialAccount | null>(null);
  const [form, setForm] = useState({ displayName: "", handle: "", notes: "" });

  const save = useMutation({
    mutationFn: (a: SocialAccount) => repository.updateAccount(a.id, form, PLATFORMS[a.platform].name),
    onSuccess: async () => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["accounts"] }), qc.invalidateQueries({ queryKey: ["activity"] })]);
      toast.success("تم حفظ بيانات الحساب."); setEditing(null);
    },
    onError: () => toast.error("تعذّر الحفظ."),
  });

  const open = (a: SocialAccount) => { setForm({ displayName: a.displayName, handle: a.handle, notes: a.notes }); setEditing(a); };

  return (
    <>
      <PageHeader title="الحسابات" description="بيانات حسابات المنصة على كل شبكة، وحالة الربط الرسمي." />
      <div className="mb-6 flex gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-warning" />
        <p>لم يُربط أي حساب بعد. الربط يتم فقط عبر الواجهات الرسمية لكل منصة، وحتى ذلك الحين تُحفظ المنشورات وتُجدول داخل الاستوديو دون نشرها فعلياً.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {accounts.map((a) => {
          const pending = posts.filter((p) => p.platforms.includes(a.platform) && (p.status === "scheduled" || p.status === "ready")).length;
          return (
            <article key={a.id} className="rounded-xl border border-border bg-card p-5">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <PlatformIcon platform={a.platform} size="lg" />
                  <div className="min-w-0">
                    <h2 className="truncate font-semibold">{a.displayName || PLATFORMS[a.platform].name}</h2>
                    <p className="truncate text-sm text-muted-foreground" dir="ltr">{a.handle}</p>
                  </div>
                </div>
                <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">{CONN[a.connection]}</span>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-lg bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">المنصة</dt><dd className="font-medium">{PLATFORMS[a.platform].name}</dd></div>
                <div className="rounded-lg bg-muted/60 p-3"><dt className="text-xs text-muted-foreground">بانتظار النشر</dt><dd className="font-medium">{pending} منشور</dd></div>
              </dl>
              {a.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-muted-foreground">{a.notes}</p>}
              <p className="mt-3 flex gap-2 text-xs text-muted-foreground"><PlugZap className="size-3.5 shrink-0" />{API_NOTE[a.platform]}</p>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => open(a)}><Pencil className="size-4" /> تعديل البيانات</Button>
                <Button size="sm" variant="outline" disabled title="سيتوفر بعد إعداد الواجهة الرسمية">ربط الحساب</Button>
              </div>
            </article>
          );
        })}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>تعديل حساب {editing && PLATFORMS[editing.platform].name}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2"><Label htmlFor="dn">اسم العرض</Label><Input id="dn" value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="hd">المعرّف أو الرابط</Label><Input id="hd" dir="ltr" value={form.handle} onChange={(e) => setForm({ ...form, handle: e.target.value })} /></div>
            <div className="space-y-2"><Label htmlFor="nt">ملاحظات داخلية</Label><Textarea id="nt" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
          </div>
          <DialogFooter><Button disabled={save.isPending} onClick={() => editing && save.mutate(editing)}>{save.isPending ? "جارٍ الحفظ…" : "حفظ"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
