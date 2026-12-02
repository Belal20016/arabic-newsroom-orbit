import { Link, useNavigate, useRouteContext, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "./Logo";
import { BarChart3, CalendarDays, History, Image, ImagePlay, LayoutDashboard, LogOut, Menu, PenSquare, Share2, Sparkles, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
  { to: "/compose", label: "إنشاء منشور", icon: PenSquare },
  { to: "/calendar", label: "تقويم النشر", icon: CalendarDays },
  { to: "/media", label: "مكتبة الوسائط", icon: Image },
  { to: "/assistant", label: "مساعد الكتابة", icon: Sparkles },
  { to: "/image-editor", label: "محرر صور الأخبار", icon: ImagePlay },
  { to: "/history", label: "سجل النشر", icon: History },
  { to: "/analytics", label: "التحليلات", icon: BarChart3 },
  { to: "/accounts", label: "الحسابات", icon: Share2 },
  { to: "/team", label: "الفريق", icon: Users },
] as const;

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/dashboard" className="flex items-center gap-3 px-2" aria-label="ARABI365 STUDIO">
      <Logo priority imgClassName={compact ? "h-6" : "h-8"} className={compact ? "px-2 py-1.5" : ""} />
      <span className="text-[11px] font-semibold tracking-[0.25em] text-muted-foreground" dir="ltr">STUDIO</span>
    </Link>
  );
}

function UserBox() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useRouteContext({ from: "/_authenticated" });
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3">
      <span className="min-w-0 truncate text-xs text-muted-foreground" dir="ltr">{user.email}</span>
      <button onClick={signOut} className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs hover:bg-accent" aria-label="تسجيل الخروج">
        <LogOut className="size-3.5" /> خروج
      </button>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="mt-8 flex flex-col gap-1">
      {NAV.map((item) => {
        const active = path.startsWith(item.to);
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
            )}
          >
            <item.icon className={cn("size-[18px] shrink-0", active && "text-primary")} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 right-0 hidden w-64 border-l border-sidebar-border bg-sidebar p-4 lg:block">
        <Brand />
        <NavList />
        <div className="absolute inset-x-4 bottom-4 space-y-2">
          <p className="rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3 text-xs text-muted-foreground">النشر الفعلي غير مفعّل حتى ربط الحسابات الرسمية.</p>
          <UserBox />
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur lg:hidden">
        <Brand compact />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-accent" aria-label="القائمة">
          <Menu className="size-5" />
        </button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 border-sidebar-border bg-sidebar p-4">
          <SheetTitle className="sr-only">القائمة</SheetTitle>
          <Brand />
          <NavList onNavigate={() => setOpen(false)} />
          <div className="mt-6"><UserBox /></div>
        </SheetContent>
      </Sheet>

      <main className="lg:mr-64">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
