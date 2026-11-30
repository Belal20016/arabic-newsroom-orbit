import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/app/PageHeader";
import { inviteMember, listTeam, removeMember } from "@/lib/team.functions";

export const Route = createFileRoute("/_authenticated/team")({
  head: () => ({ meta: [{ title: "الفريق | ARABI365 STUDIO" }] }),
  component: TeamPage,
});

const ROLE: Record<string, string> = { admin: "مدير", editor: "محرر" };

function TeamPage() {
  const { role } = Route.useRouteContext();
  const qc = useQueryClient();
  const list = useServerFn(listTeam);
  const invite = useServerFn(inviteMember);
  const remove = useServerFn(removeMember);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<"editor" | "admin">("editor");
  const q = useQuery({ queryKey: ["team"], queryFn: () => list(), enabled: role === "admin" });
  const inv = useMutation({
    mutationFn: () => invite({ data: { email, role: newRole } }),
    onSuccess: (r) => { if (r.ok) { toast.success("تمت إضافة العضو."); setEmail(""); qc.invalidateQueries({ queryKey: ["team"] }); } else toast.error(r.error); },
    onError: () => toast.error("تعذّر تنفيذ العملية."),
  });
  const rm = useMutation({
    mutationFn: (userId: string) => remove({ data: { userId } }),
    onSuccess: (r) => { if (r.ok) qc.invalidateQueries({ queryKey: ["team"] }); else toast.error(r.error); },
  });

  if (role !== "admin") return <div className="p-6"><PageHeader title="الفريق" description="إدارة الفريق متاحة للمدير فقط." /></div>;

  return (
    <div className="space-y-6">
      <PageHeader title="الفريق" description="دعوة الأعضاء وتحديد أدوارهم. لا يوجد تسجيل عام." />
      <form onSubmit={(e) => { e.preventDefault(); inv.mutate(); }} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row">
        <Input type="email" dir="ltr" required placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="البريد الإلكتروني" />
        <select className="rounded-md border border-input bg-background px-3 text-sm" value={newRole} onChange={(e) => setNewRole(e.target.value as "editor" | "admin")} aria-label="الدور">
          <option value="editor">محرر</option><option value="admin">مدير</option>
        </select>
        <Button type="submit" disabled={inv.isPending}>دعوة / إضافة</Button>
      </form>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {(q.data ?? []).map((u) => (
          <div key={u.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border p-4 last:border-0">
            <div className="min-w-0"><p className="truncate text-sm" dir="ltr">{u.email}</p><p className="text-xs text-muted-foreground">{u.role ? ROLE[u.role] : "خارج الفريق"}</p></div>
            {u.role && <Button size="sm" variant="ghost" onClick={() => rm.mutate(u.id)}>إزالة من الفريق</Button>}
          </div>
        ))}
      </div>
    </div>
  );
}
