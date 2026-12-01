import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Loader2, Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { runAssistant } from "@/lib/assistant.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "مساعد الكتابة | ARABI365 STUDIO" },
      { name: "description", content: "مساعد ذكي لكتابة العناوين والمنشورات والتلخيص والتدقيق." },
      { property: "og:title", content: "مساعد الكتابة | ARABI365 STUDIO" },
      { property: "og:description", content: "مساعد ذكي لكتابة العناوين والمنشورات والتلخيص والتدقيق." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

const TASKS = [
  { id: "captions", label: "نصوص المنشورات" }, { id: "headlines", label: "عناوين" }, { id: "summary", label: "تلخيص" },
  { id: "rewrite", label: "إعادة صياغة" }, { id: "hashtags", label: "وسوم" }, { id: "proofread", label: "تدقيق لغوي" },
] as const;
const TONES = [{ id: "neutral", label: "محايد" }, { id: "urgent", label: "عاجل" }, { id: "engaging", label: "جذاب" }, { id: "formal", label: "رسمي" }] as const;
const PLATS = [{ id: "all", label: "كل المنصات" }, { id: "facebook", label: "فيسبوك" }, { id: "instagram", label: "إنستغرام" }, { id: "x", label: "إكس" }, { id: "telegram", label: "تيليغرام" }] as const;

function Pills<T extends string>({ label, items, value, onChange }: { label: string; items: readonly { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
        {items.map((i) => <button key={i.id} type="button" aria-pressed={value === i.id} onClick={() => onChange(i.id)} className={cn("rounded-full border px-3 py-1.5 text-sm", value === i.id ? "border-primary bg-primary/10 text-foreground" : "border-border text-muted-foreground hover:bg-accent")}>{i.label}</button>)}
      </div>
    </div>
  );
}

function AssistantPage() {
  const [task, setTask] = useState<(typeof TASKS)[number]["id"]>("captions");
  const [tone, setTone] = useState<(typeof TONES)[number]["id"]>("neutral");
  const [platform, setPlatform] = useState<(typeof PLATS)[number]["id"]>("all");
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const call = useServerFn(runAssistant);
  const run = useMutation({
    mutationFn: () => call({ data: { task, tone, platform, text } }),
    onSuccess: (r) => { if (r.ok) { setResult(r.text); setError(""); } else setError(r.error); },
    onError: (e) => setError(e instanceof Error && /Forbidden/.test(e.message) ? "هذه الأداة متاحة لأعضاء الفريق فقط." : "تعذّر تشغيل المساعد الآن. حاول مرة أخرى."),
  });
  const tooShort = text.trim().length < 10;

  return (
    <>
      <PageHeader title="مساعد الكتابة" description="ألصق نص الخبر واختر المهمة. المساعد لا يضيف حقائق غير موجودة في النص، فراجع النتيجة قبل استخدامها." />
      <div className="grid gap-6 xl:grid-cols-2">
        <form className="space-y-5 rounded-xl border border-border bg-card p-5" onSubmit={(e) => { e.preventDefault(); if (!tooShort) run.mutate(); }}>
          <Pills label="المهمة" items={TASKS} value={task} onChange={setTask} />
          <Pills label="الأسلوب" items={TONES} value={tone} onChange={setTone} />
          <Pills label="المنصة" items={PLATS} value={platform} onChange={setPlatform} />
          <div className="space-y-2">
            <Label htmlFor="src">نص الخبر</Label>
            <Textarea id="src" rows={10} maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} placeholder="ألصق الخبر هنا (10 أحرف على الأقل)…" />
            <p className="text-xs text-muted-foreground" dir="ltr">{text.length} / 8000</p>
          </div>
          <Button type="submit" className="w-full bg-gradient-primary" disabled={tooShort || run.isPending}>
            {run.isPending ? <><Loader2 className="size-4 animate-spin" /> جارٍ الكتابة…</> : <><Sparkles className="size-4" /> شغّل المساعد</>}
          </Button>
        </form>
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-semibold">النتيجة</h2>
            <Button variant="ghost" size="sm" disabled={!result} onClick={async () => { await navigator.clipboard.writeText(result); toast.success("تم النسخ."); }}><Copy className="size-4" /> نسخ</Button>
          </div>
          {error && <p role="alert" className="mb-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          {run.isPending ? <p className="py-12 text-center text-sm text-muted-foreground">قد يستغرق ذلك بضع ثوانٍ…</p>
            : result ? <p className="whitespace-pre-wrap leading-8">{result}</p>
            : <p className="py-12 text-center text-sm text-muted-foreground">ستظهر النتيجة هنا.</p>}
        </section>
      </div>
    </>
  );
}
