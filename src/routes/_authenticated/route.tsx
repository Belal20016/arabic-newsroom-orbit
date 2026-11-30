import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { AppShell } from "@/components/app/AppShell";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw redirect({ to: "/auth" });
    const { data: row } = await supabase.from("team_members").select("role").eq("user_id", data.user.id).maybeSingle();
    return { user: data.user, role: (row?.role ?? null) as "admin" | "editor" | null };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const { role, user } = Route.useRouteContext();
  if (!role) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-2xl border border-border bg-card p-8 text-center">
          <Logo className="mx-auto mb-6 px-5 py-3" imgClassName="h-12" />
          <h1 className="text-xl font-bold">لا تملك صلاحية الوصول</h1>
          <p className="mt-2 text-sm text-muted-foreground">الحساب <span dir="ltr">{user.email}</span> ليس ضمن فريق التحرير. اطلب من المدير دعوتك.</p>
          <Button className="mt-6" variant="outline" onClick={async () => { await supabase.auth.signOut(); window.location.href = "/auth"; }}>تسجيل الخروج</Button>
        </div>
      </div>
    );
  }
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
