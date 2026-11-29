import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/app/Logo";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | ARABI365 STUDIO" },
      { name: "description", content: "دخول فريق التحرير إلى استوديو النشر عربي 365." },
      { property: "og:title", content: "تسجيل الدخول | ARABI365 STUDIO" },
      { property: "og:description", content: "دخول فريق التحرير إلى استوديو النشر عربي 365." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function GoogleG() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
  );
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => { if (data.user) navigate({ to: "/dashboard", replace: true }); });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: "/dashboard", replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw new Error(error.message.includes("Invalid") ? "البريد أو كلمة المرور غير صحيحة." : error.message.includes("confirmed") ? "يرجى تأكيد بريدك الإلكتروني أولاً." : error.message);
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: name } } });
        if (error) throw new Error(error.message);
        toast.success("تم إنشاء الحساب. افتح بريدك الإلكتروني لتأكيده ثم سجّل الدخول.", { duration: 8000 });
        setMode("signin");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw new Error(error.message);
        toast.success("أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك.");
        setMode("signin");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "حدث خطأ غير متوقع.");
    } finally {
      setBusy(false);
    }
  };

  const social = async (provider: "google" | "lovable") => {
    const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
    if (result.error) toast.error("تعذّر تسجيل الدخول. حاول مرة أخرى.");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <Logo priority className="px-6 py-4" imgClassName="h-16 md:h-20" />
          <p className="text-xs font-semibold tracking-[0.35em] text-muted-foreground" dir="ltr">STUDIO</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-elegant">
          <h1 className="text-xl font-bold">{mode === "signin" ? "تسجيل الدخول" : mode === "signup" ? "إنشاء حساب للفريق" : "استعادة كلمة المرور"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">لوحة النشر الخاصة بفريق تحرير عربي 365.</p>

          {mode !== "forgot" && (
            <div className="mt-5 grid gap-2">
              <Button type="button" variant="outline" className="border-[#8E918F] bg-[#131314] text-[#E3E3E3] hover:bg-[#131314]/90 hover:text-[#E3E3E3]" onClick={() => social("google")}>
                <GoogleG /> المتابعة باستخدام Google
              </Button>
              <Button type="button" variant="outline" onClick={() => social("lovable")}>
                <LovableMark /> المتابعة باستخدام Lovable
              </Button>
              <div className="my-2 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />أو بالبريد الإلكتروني<span className="h-px flex-1 bg-border" /></div>
            </div>
          )}

          <form onSubmit={submit} className="mt-3 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2"><Label htmlFor="name">الاسم</Label><Input id="name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
            )}
            <div className="space-y-2"><Label htmlFor="email">البريد الإلكتروني</Label><Input id="email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            {mode !== "forgot" && (
              <div className="space-y-2"><Label htmlFor="password">كلمة المرور</Label><Input id="password" type="password" dir="ltr" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            )}
            <Button type="submit" className="w-full bg-gradient-primary" disabled={busy}>
              {busy ? "جارٍ التنفيذ…" : mode === "signin" ? "دخول" : mode === "signup" ? "إنشاء الحساب" : "إرسال الرابط"}
            </Button>
          </form>
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
            {mode === "signin" ? (
              <>
                <button className="text-primary hover:underline" onClick={() => setMode("signup")}>إنشاء حساب جديد</button>
                <button className="text-muted-foreground hover:text-foreground" onClick={() => setMode("forgot")}>نسيت كلمة المرور؟</button>
              </>
            ) : (
              <button className="text-primary hover:underline" onClick={() => setMode("signin")}>العودة لتسجيل الدخول</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
