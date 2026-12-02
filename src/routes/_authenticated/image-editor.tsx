import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, ImageUp, Move, RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { generateNewsPhoto } from "@/lib/news-image.functions";
import { BREAKING_4x5 as T, fitHeadline } from "@/lib/news-templates";

export const Route = createFileRoute("/_authenticated/image-editor")({
  head: () => ({
    meta: [
      { title: "محرر صور الأخبار | ARABI365 STUDIO" },
      { name: "description", content: "قوالب صور الأخبار العاجلة مع توليد الصور بالذكاء الاصطناعي." },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Cairo:wght@800&display=swap" },
    ],
  }),
  component: ImageEditor,
});

const imageCache = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string) {
  let p = imageCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
    imageCache.set(src, p);
  }
  return p;
}

interface Settings { headline: string; photo: string; zoom: number; offsetX: number; offsetY: number; size: number; lineHeight: number; autoFit: boolean }

async function render(canvas: HTMLCanvasElement, s: Settings) {
  const k = T.output.w / T.design.w;
  canvas.width = T.output.w; canvas.height = T.output.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const [photo, footer, badge, logo] = await Promise.all([loadImage(s.photo), loadImage(T.footer.src), loadImage(T.badge.src), loadImage(T.logo.src)]);
  await document.fonts.load(`${T.headline.weight} 60px "${T.headline.font}"`).catch(() => undefined);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingQuality = "high";
  // 1. Photo layer (cover + zoom + pan), clipped to the photo area.
  const b = T.photo;
  const cover = Math.max(b.w / photo.width, b.h / photo.height) * s.zoom;
  const dw = photo.width * cover, dh = photo.height * cover;
  const dx = b.x + (b.w - dw) / 2 + ((dw - b.w) / 2) * s.offsetX;
  const dy = b.y + (b.h - dh) / 2 + ((dh - b.h) / 2) * s.offsetY;
  ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
  ctx.fillStyle = "#222"; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.drawImage(photo, dx, dy, dw, dh); ctx.restore();
  // 2. Fixed layers.
  ctx.fillStyle = T.panel.color; ctx.fillRect(T.panel.x, T.panel.y, T.panel.w, T.panel.h);
  ctx.beginPath(); T.accent.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = T.accent.color; ctx.fill();
  ctx.drawImage(footer, T.footer.x, T.footer.y, T.footer.w, T.footer.h);
  ctx.drawImage(badge, T.badge.x, T.badge.y, T.badge.w, T.badge.h);
  const lh = T.logo.w * (logo.height / logo.width);
  ctx.drawImage(logo, T.logo.x, T.logo.y + (T.logo.h - lh) / 2, T.logo.w, lh);
  // 3. Headline, wrapped, fitted and centred in the panel.
  const h = T.headline;
  const fontAt = (size: number) => `${h.weight} ${size}px "${h.font}", "IBM Plex Sans Arabic", sans-serif`;
  const measureAt = (t: string, size: number) => { ctx.font = fontAt(size); return ctx.measureText(t).width; };
  const { size, lines } = s.autoFit ? fitHeadline(s.headline, h, s.size, h.minSize, s.lineHeight, measureAt) : fitHeadline(s.headline, { w: h.w, h: Infinity }, s.size, s.size, s.lineHeight, measureAt);
  ctx.font = fontAt(size); ctx.fillStyle = h.color; ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const step = size * s.lineHeight;
  const top = h.y + (h.h - lines.length * step) / 2 + step / 2;
  lines.forEach((line, i) => ctx.fillText(line, h.x + h.w / 2, top + i * step));
  return size;
}

function ImageEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [s, setS] = useState<Settings>({ headline: T.sampleHeadline, photo: T.samplePhoto, zoom: 1, offsetX: 0, offsetY: 0, size: T.headline.defaultSize, lineHeight: T.headline.defaultLineHeight, autoFit: true });
  const [usedSize, setUsedSize] = useState<number | null>(null);
  const set = <K extends keyof Settings>(key: K, v: Settings[K]) => setS((c) => ({ ...c, [key]: v }));
  const objectUrl = useRef<string | null>(null);
  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  useEffect(() => {
    let live = true;
    const c = canvasRef.current;
    if (c) render(c, s).then((size) => live && setUsedSize(size ?? null)).catch(() => toast.error("تعذّر تحميل إحدى طبقات القالب."));
    return () => { live = false; };
  }, [s]);

  const setPhoto = (url: string) => setS((c) => ({ ...c, photo: url, zoom: 1, offsetX: 0, offsetY: 0 }));
  const onFile = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(f);
    setPhoto(objectUrl.current);
  };

  const generate = useServerFn(generateNewsPhoto);
  const gen = useMutation({
    mutationFn: () => generate({ data: { headline: s.headline } }),
    onSuccess: (r) => { if (r.ok) { setPhoto(r.dataUrl); toast.success("تم توليد الصورة ووضعها في القالب."); } else toast.error(r.error); },
    onError: () => toast.error("تعذّر توليد الصورة. تأكد من صلاحيتك وحاول مرة أخرى."),
  });

  // Drag on the preview to pan the photo.
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: s.offsetX, oy: s.offsetY }; };
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current; const c = canvasRef.current;
    if (!d || !c) return;
    const r = c.getBoundingClientRect();
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    setS((cur) => ({ ...cur, offsetX: clamp(d.ox + ((e.clientX - d.x) / r.width) * 4 / cur.zoom), offsetY: clamp(d.oy + ((e.clientY - d.y) / (r.height * 0.58)) * 4 / cur.zoom) }));
  }, []);

  const exportPng = () => {
    canvasRef.current?.toBlob((blob) => {
      if (!blob) { toast.error("تعذّر تصدير الصورة."); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `arabi365-breaking-${Date.now()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }, "image/png");
  };

  return (
    <>
      <PageHeader title="محرر صور الأخبار" description={`القالب: ${T.name} — ${T.output.w} × ${T.output.h} بكسل`} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-xl border border-border bg-card p-4">
          <canvas ref={canvasRef} aria-label="معاينة التصميم" className="mx-auto block h-auto w-full max-w-[520px] cursor-grab touch-none rounded-lg shadow-lg active:cursor-grabbing"
            onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)} />
          <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted-foreground"><Move className="size-3.5" /> اسحب الصورة لتحريكها داخل منطقة الصورة</p>
        </section>

        <aside className="space-y-5">
          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Label htmlFor="headline">العنوان</Label>
            <Textarea id="headline" rows={4} value={s.headline} onChange={(e) => set("headline", e.target.value)} placeholder="اكتب عنوان الخبر العاجل…" />
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="autofit" className="text-sm font-normal">ملاءمة تلقائية داخل اللوحة الحمراء</Label>
              <Switch id="autofit" checked={s.autoFit} onCheckedChange={(v) => set("autoFit", v)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>حجم الخط</span><span dir="ltr" className="text-muted-foreground">{s.size}{s.autoFit && usedSize !== null && usedSize !== s.size ? ` → ${usedSize}` : ""}</span></div>
              <Slider aria-label="حجم الخط" min={30} max={110} step={1} value={[s.size]} onValueChange={([v]) => set("size", v ?? s.size)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>تباعد الأسطر</span><span dir="ltr" className="text-muted-foreground">{s.lineHeight.toFixed(2)}</span></div>
              <Slider aria-label="تباعد الأسطر" min={1.1} max={2.2} step={0.05} value={[s.lineHeight]} onValueChange={([v]) => set("lineHeight", v ?? s.lineHeight)} />
            </div>
          </section>

          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">الصورة</h2>
            <Button className="w-full bg-gradient-primary" disabled={gen.isPending || s.headline.trim().length < 5} onClick={() => gen.mutate()}>
              <Sparkles className="size-4" /> {gen.isPending ? "جارٍ توليد الصورة… قد يستغرق دقيقة" : "توليد صورة من العنوان"}
            </Button>
            <Button variant="secondary" className="w-full" asChild>
              <label className="cursor-pointer"><ImageUp className="size-4" /> رفع صورة من جهازك<input type="file" accept="image/*" className="sr-only" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
            </Button>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>التكبير</span><span dir="ltr" className="text-muted-foreground">{s.zoom.toFixed(2)}×</span></div>
              <Slider aria-label="التكبير" min={1} max={3} step={0.01} value={[s.zoom]} onValueChange={([v]) => set("zoom", v ?? s.zoom)} />
            </div>
            <Button variant="ghost" size="sm" onClick={() => setS((c) => ({ ...c, zoom: 1, offsetX: 0, offsetY: 0 }))}><RotateCcw className="size-4" /> إعادة ضبط القص</Button>
          </section>

          <Button className="w-full" size="lg" onClick={exportPng}><Download className="size-4" /> تصدير PNG ({T.output.w}×{T.output.h})</Button>
          <p className="text-xs text-muted-foreground">الشعار وشارة «عاجل» واللوحة الحمراء والتذييل طبقات ثابتة لا تتغير؛ تتغير الصورة والعنوان فقط.</p>
        </aside>
      </div>
    </>
  );
}
