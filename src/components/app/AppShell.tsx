import { Link, useRouterState } from "@tanstack/react-router";
import { BarChart3, CalendarDays, History, Image, LayoutDashboard, Menu, PenSquare, Share2, Sparkles } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "لوحة التحكم", icon: LayoutDashboard },
  { to: "/compose", label: "إنشاء منشور", icon: PenSquare },
  { to: "/calendar", label: "تقويم النشر", icon: CalendarDays },
  { to: "/media", label: "مكتبة الوسائط", icon: Image },
  { to: "/assistant", label: "مساعد الكتابة", icon: Sparkles },
  { to: "/history", label: "سجل النشر", icon: History },
  { to: "/analytics", label: "التحليلات", icon: BarChart3 },
  { to: "/accounts", label: "الحسابات", icon: Share2 },
] as const;

function Brand() {
  return (
    <div className="flex items-center gap-3 px-2">
      <div className="flex size-10 items-center justify-center rounded-xl bg-gradient-primary font-bold text-primary-foreground shadow-elegant">
        365
      </div>
      <div className="leading-tight">
        <div className="font-bold tracking-wide" dir="ltr">ARABI365</div>
        <div className="text-xs text-muted-foreground" dir="ltr">STUDIO</div>
      </div>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <nav className="mt-8 flex flex-col gap-1">
      {NAV.map((item) => {
        const active = item.to === "/" ? path === "/" : path.startsWith(item.to);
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
        <div className="absolute inset-x-4 bottom-4 rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3 text-xs text-muted-foreground">
          وضع العرض: النشر الفعلي غير مفعّل حتى ربط الحسابات الرسمية.
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/85 px-4 py-3 backdrop-blur lg:hidden">
        <Brand />
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-accent" aria-label="القائمة">
          <Menu className="size-5" />
        </button>
      </header>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-72 border-sidebar-border bg-sidebar p-4">
          <SheetTitle className="sr-only">القائمة</SheetTitle>
          <Brand />
          <NavList onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>

      <main className="lg:mr-64">
        <div className="mx-auto max-w-7xl px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
