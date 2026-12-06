import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Archive, Download, ImageUp, LayoutTemplate, Move, RotateCcw, Sparkles } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { generateNewsPhoto } from "@/lib/news-image.functions";
import {
  BREAKING_4x5,
  NEWS_TEMPLATES,
  fitHeadline,
  hasPhotoArea,
  isGraphicTemplate,
  templateThumbnail,
  type AnyNewsTemplate,
} from "@/lib/news-templates";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/image-editor")({
  head: () => ({
    meta: [
      { title: "محرر صور الأخبار | ARABI365 STUDIO" },
      { name: "description", content: "قوالب صور الأخبار العاجلة مع توليد الصور بالذكاء الاصطناعي." },
      { property: "og:title", content: "محرر صور الأخبار | ARABI365 STUDIO" },
      { property: "og:description", content: "قوالب صور الأخبار العاجلة مع توليد الصور بالذكاء الاصطناعي." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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

interface Settings {
  templateId: string;
  headline: string;
  photo: string;
  zoom: number;
  offsetX: number;
  offsetY: number;
  size: number;
  lineHeight: number;
  autoFit: boolean;
  extras: Record<string, string>;
  /** Optional disclosure tag drawn top-left; none by default. */
  tag?: "ai" | "archive" | null;
}

function applyPortraitEffect(
  ctx: CanvasRenderingContext2D,
  photo: { x: number; y: number; w: number; h: number },
  effect: { fadeHeight: number; glowHeight: number },
) {
  const edge = photo.y + photo.h;

  // Blend the portrait into the quote panel instead of leaving a hard pasted edge.
  const blend = ctx.createLinearGradient(0, edge - effect.fadeHeight, 0, edge + 8);
  blend.addColorStop(0, "rgba(10, 14, 22, 0)");
  blend.addColorStop(0.55, "rgba(10, 14, 22, 0.12)");
  blend.addColorStop(1, "rgba(10, 14, 22, 0.78)");
  ctx.fillStyle = blend;
  ctx.fillRect(photo.x, edge - effect.fadeHeight, photo.w, effect.fadeHeight + 8);

  // A restrained cinematic halo and a fine luminous line above the quote box.
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  const halo = ctx.createLinearGradient(0, edge - effect.glowHeight, 0, edge + effect.glowHeight);
  halo.addColorStop(0, "rgba(157, 190, 232, 0)");
  halo.addColorStop(0.5, "rgba(157, 190, 232, 0.16)");
  halo.addColorStop(1, "rgba(157, 190, 232, 0)");
  ctx.fillStyle = halo;
  ctx.fillRect(photo.x, edge - effect.glowHeight, photo.w, effect.glowHeight * 2);

  const light = ctx.createLinearGradient(photo.x, 0, photo.x + photo.w, 0);
  light.addColorStop(0, "rgba(205, 222, 244, 0.08)");
  light.addColorStop(0.18, "rgba(205, 222, 244, 0.48)");
  light.addColorStop(0.5, "rgba(235, 242, 252, 0.82)");
  light.addColorStop(0.82, "rgba(205, 222, 244, 0.48)");
  light.addColorStop(1, "rgba(205, 222, 244, 0.08)");
  ctx.fillStyle = light;
  ctx.shadowColor = "rgba(157, 190, 232, 0.5)";
  ctx.shadowBlur = 10;
  ctx.fillRect(photo.x, edge - 1, photo.w, 2);
  ctx.restore();
}

const TAG_TEXT = { ai: "مولّد بالذكاء الاصطناعي", archive: "صورة أرشيفية" } as const;

// Small translucent black tag in the top-left corner, vertically aligned with the logo.
function drawTag(ctx: CanvasRenderingContext2D, template: AnyNewsTemplate, tag: "ai" | "archive") {
  const W = template.design.w;
  const fs = Math.round(W * 0.022);
  const padX = fs * 0.8, gap = fs * 0.45, icon = fs * 1.05, h = fs * 2.1;
  ctx.save();
  ctx.font = `600 ${fs}px "IBM Plex Sans Arabic", sans-serif`;
  const tw = ctx.measureText(TAG_TEXT[tag]).width;
  const w = padX * 2 + icon + gap + tw;
  const L = template.logo;
  const x = L ? Math.max(W * 0.03, W - L.x - L.w) : W * 0.04;
  const y = L ? L.y + L.h / 2 - h / 2 : W * 0.04;
  ctx.fillStyle = "rgba(0,0,0,0.6)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = Math.max(1, fs * 0.06); ctx.stroke();
  // Icon on the right (RTL start), text to its left.
  const cx = x + w - padX - icon / 2, cy = y + h / 2, r = icon / 2;
  ctx.fillStyle = "#fff"; ctx.strokeStyle = "#fff";
  if (tag === "ai") {
    const star = (sx: number, sy: number, R: number) => { ctx.beginPath(); ctx.moveTo(sx, sy - R); ctx.quadraticCurveTo(sx, sy, sx + R, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + R); ctx.quadraticCurveTo(sx, sy, sx - R, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - R); ctx.fill(); };
    star(cx - r * 0.15, cy + r * 0.1, r * 0.85); star(cx + r * 0.6, cy - r * 0.6, r * 0.38);
  } else {
    ctx.lineWidth = Math.max(1.5, fs * 0.1); ctx.lineJoin = "round";
    ctx.strokeRect(cx - r * 0.9, cy - r * 0.75, r * 1.8, r * 0.5);
    ctx.strokeRect(cx - r * 0.75, cy - r * 0.25, r * 1.5, r);
    ctx.beginPath(); ctx.moveTo(cx - r * 0.3, cy + r * 0.2); ctx.lineTo(cx + r * 0.3, cy + r * 0.2); ctx.stroke();
  }
  ctx.direction = "rtl"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
  ctx.fillText(TAG_TEXT[tag], cx - r - gap, cy + fs * 0.05);
  ctx.restore();
}

async function render(canvas: HTMLCanvasElement, s: Settings, template: AnyNewsTemplate) {
  const k = template.output.w / template.design.w;
  canvas.width = template.output.w;
  canvas.height = template.output.h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  await document.fonts.load(`${template.headline.weight} 60px "${template.headline.font}"`).catch(() => undefined);
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (isGraphicTemplate(template)) {
    // Every fixed element comes from the reconstructed original artwork.
    const background = await loadImage(template.background.src);
    ctx.drawImage(background, 0, 0, template.design.w, template.design.h);
    if (template.photo && s.photo) {
      const [photo, logo] = await Promise.all([loadImage(s.photo), template.logo ? loadImage(template.logo.src) : Promise.resolve(null)]);
      const b = template.photo;
      const cover = Math.max(b.w / photo.width, b.h / photo.height) * s.zoom;
      const dw = photo.width * cover, dh = photo.height * cover;
      const dx = b.x + (b.w - dw) / 2 + ((dw - b.w) / 2) * s.offsetX;
      const dy = b.y + (b.h - dh) / 2 + ((dh - b.h) / 2) * s.offsetY;
      ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
      ctx.drawImage(photo, dx, dy, dw, dh); ctx.restore();
      if (logo && template.logo) {
        const L = template.logo; const lh = L.w * (logo.height / logo.width);
        ctx.drawImage(logo, L.x, L.y + (L.h - lh) / 2, L.w, lh);
      }
    }
    if (template.photo && template.portraitEffect) {
      applyPortraitEffect(ctx, template.photo, template.portraitEffect);
    }
  } else {
    const [photo, footer, badge, logo] = await Promise.all([
      loadImage(s.photo),
      loadImage(template.footer.src),
      loadImage(template.badge.src),
      loadImage(template.logo.src),
    ]);
    // 1. Photo layer (cover + zoom + pan), clipped to the photo area.
    const b = template.photo;
    const cover = Math.max(b.w / photo.width, b.h / photo.height) * s.zoom;
    const dw = photo.width * cover, dh = photo.height * cover;
    const dx = b.x + (b.w - dw) / 2 + ((dw - b.w) / 2) * s.offsetX;
    const dy = b.y + (b.h - dh) / 2 + ((dh - b.h) / 2) * s.offsetY;
    ctx.save(); ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    ctx.fillStyle = "#222"; ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.drawImage(photo, dx, dy, dw, dh); ctx.restore();
    // 2. Fixed layers.
    ctx.fillStyle = template.panel.color; ctx.fillRect(template.panel.x, template.panel.y, template.panel.w, template.panel.h);
    ctx.beginPath(); template.accent.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = template.accent.color; ctx.fill();
    ctx.drawImage(footer, template.footer.x, template.footer.y, template.footer.w, template.footer.h);
    ctx.drawImage(badge, template.badge.x, template.badge.y, template.badge.w, template.badge.h);
    const lh = template.logo.w * (logo.height / logo.width);
    ctx.drawImage(logo, template.logo.x, template.logo.y + (template.logo.h - lh) / 2, template.logo.w, lh);
  }

  // 3. Editable Arabic headline, wrapped, fitted and centred in its template area.
  const h = template.headline;
  const fontAt = (size: number) => `${h.weight} ${size}px "${h.font}", "IBM Plex Sans Arabic", sans-serif`;
  const measureAt = (t: string, size: number) => { ctx.font = fontAt(size); return ctx.measureText(t).width; };
  const { size, lines } = s.autoFit
    ? fitHeadline(s.headline, h, s.size, h.minSize, s.lineHeight, measureAt)
    : fitHeadline(s.headline, { w: h.w, h: Infinity }, s.size, s.size, s.lineHeight, measureAt);
  ctx.font = fontAt(size);
  ctx.fillStyle = h.color;
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const step = size * s.lineHeight;
  const top = h.y + (h.h - lines.length * step) / 2 + step / 2;
  lines.forEach((line, i) => ctx.fillText(line, h.x + h.w / 2, top + i * step));

  // 4. Optional single-line texts, right-aligned and shrunk to fit their box.
  if (isGraphicTemplate(template)) {
    for (const t of template.extraTexts ?? []) {
      const text = (s.extras[t.id] ?? t.sample).trim();
      if (!text) continue;
      let fs = t.size;
      const f = (n: number) => `${t.weight} ${n}px "${h.font}", "IBM Plex Sans Arabic", sans-serif`;
      ctx.font = f(fs);
      while (fs > 12 && ctx.measureText(text).width > t.w) { fs -= 1; ctx.font = f(fs); }
      ctx.fillStyle = t.color;
      ctx.textAlign = "right";
      ctx.fillText(text, t.x + t.w, t.y + t.h / 2);
    }
  }

  // 5. Optional disclosure tag, part of the exported PNG.
  if (s.tag) drawTag(ctx, template, s.tag);
  return size;
}

function ImageEditor() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [s, setS] = useState<Settings>({
    templateId: BREAKING_4x5.id,
    headline: BREAKING_4x5.sampleHeadline,
    photo: BREAKING_4x5.samplePhoto,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    size: BREAKING_4x5.headline.defaultSize,
    lineHeight: BREAKING_4x5.headline.defaultLineHeight,
    autoFit: true,
    extras: {},
  });
  const [usedSize, setUsedSize] = useState<number | null>(null);
  const activeTemplate = NEWS_TEMPLATES.find((template) => template.id === s.templateId) ?? BREAKING_4x5;
  const graphicTemplate = isGraphicTemplate(activeTemplate);
  const photoEditable = hasPhotoArea(activeTemplate);
  const set = <K extends keyof Settings>(key: K, v: Settings[K]) => setS((c) => ({ ...c, [key]: v }));
  const objectUrl = useRef<string | null>(null);
  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  useEffect(() => {
    let live = true;
    const c = canvasRef.current;
    if (c) render(c, s, activeTemplate).then((size) => live && setUsedSize(size ?? null)).catch(() => toast.error("تعذّر تحميل إحدى طبقات القالب."));
    return () => { live = false; };
  }, [s, activeTemplate]);

  const selectTemplate = (template: AnyNewsTemplate) => {
    setS((current) => {
      const previous = NEWS_TEMPLATES.find((item) => item.id === current.templateId);
      const useSample = !current.headline.trim() || previous?.sampleHeadline === current.headline;
      return {
        ...current,
        templateId: template.id,
        headline: useSample ? template.sampleHeadline : current.headline,
        size: template.headline.defaultSize,
        lineHeight: template.headline.defaultLineHeight,
        extras: {},
        ...(template.id === previous?.id ? {} : { photo: isGraphicTemplate(template) ? "" : BREAKING_4x5.samplePhoto, zoom: 1, offsetX: 0, offsetY: 0 }),
      };
    });
    setUsedSize(null);
  };

  const setPhoto = (url: string) => setS((c) => ({ ...c, photo: url, zoom: 1, offsetX: 0, offsetY: 0 }));
  const onFile = (f: File | undefined) => {
    if (!f || !f.type.startsWith("image/")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(f);
    setPhoto(objectUrl.current);
  };

  const [description, setDescription] = useState("");
  const [generatedOnce, setGeneratedOnce] = useState(false);
  const generate = useServerFn(generateNewsPhoto);
  const gen = useMutation({
    mutationFn: () => generate({ data: { description } }),
    onSuccess: (r) => { if (r.ok) { setPhoto(r.dataUrl); setGeneratedOnce(true); toast.success("تم توليد الصورة ووضعها في القالب."); } else toast.error(r.error); },
    onError: () => toast.error("تعذّر توليد الصورة. تأكد من صلاحيتك وحاول مرة أخرى."),
  });

  // Drag on the preview to pan the photo in templates that have a photo area.
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!photoEditable) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, ox: s.offsetX, oy: s.offsetY };
  };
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
      a.href = url; a.download = `arabi365-${activeTemplate.id}-${Date.now()}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }, "image/png");
  };

  return (
    <>
      <PageHeader title="محرر صور الأخبار" description={`القالب: ${activeTemplate.name} — ${activeTemplate.output.w} × ${activeTemplate.output.h} بكسل`} />

      <section aria-labelledby="template-heading" className="mb-6 rounded-xl border border-border bg-card p-4 md:p-5">
        <div className="flex items-center gap-2">
          <LayoutTemplate className="size-5 text-primary" />
          <h2 id="template-heading" className="font-semibold">قوالب التصميم</h2>
        </div>
        <p className="mt-1 text-sm text-muted-foreground">اختر قالباً ثم عدّل العنوان. تبقى العناصر الثابتة لكل تصميم دون تغيير.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:max-w-2xl">
          {NEWS_TEMPLATES.map((template) => {
            const selected = template.id === activeTemplate.id;
            return (
              <button
                type="button"
                key={template.id}
                aria-pressed={selected}
                onClick={() => selectTemplate(template)}
                className={cn(
                  "group rounded-xl border bg-background/40 p-3 text-right transition-colors",
                  selected ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/60 hover:bg-accent/40",
                )}
              >
                <span className="relative block overflow-hidden rounded-lg border border-border bg-muted">
                  <img src={templateThumbnail(template)} alt={`معاينة ${template.name}`} className="aspect-[4/5] w-full object-cover object-top" />
                  {selected && <span className="absolute left-2 top-2 rounded-md bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">محدد</span>}
                </span>
                <span className="mt-3 block text-sm font-semibold" dir="ltr">{template.name}</span>
                <span className="mt-1 block text-xs text-muted-foreground" dir="ltr">{template.output.w} × {template.output.h} px</span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <section className="rounded-xl border border-border bg-card p-4">
          <canvas
            ref={canvasRef}
            aria-label="معاينة التصميم"
            className={cn("mx-auto block h-auto w-full max-w-[520px] rounded-lg shadow-lg", photoEditable && "cursor-grab touch-none active:cursor-grabbing")}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
          />
          {photoEditable && <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted-foreground"><Move className="size-3.5" /> اسحب الصورة لتحريكها داخل منطقة الصورة</p>}
        </section>

        <aside className="space-y-5">
          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <Label htmlFor="headline">العنوان</Label>
            <Textarea id="headline" rows={4} value={s.headline} onChange={(e) => set("headline", e.target.value)} placeholder="اكتب عنوان الخبر العاجل…" dir="rtl" />
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="autofit" className="text-sm font-normal">ملاءمة تلقائية داخل منطقة العنوان</Label>
              <Switch id="autofit" checked={s.autoFit} onCheckedChange={(v) => set("autoFit", v)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>حجم الخط</span><span dir="ltr" className="text-muted-foreground">{s.size}{s.autoFit && usedSize !== null && usedSize !== s.size ? ` → ${usedSize}` : ""}</span></div>
              <Slider aria-label="حجم الخط" min={activeTemplate.headline.minSize} max={110} step={1} value={[s.size]} onValueChange={([v]) => set("size", v ?? s.size)} />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm"><span>تباعد الأسطر</span><span dir="ltr" className="text-muted-foreground">{s.lineHeight.toFixed(2)}</span></div>
              <Slider aria-label="تباعد الأسطر" min={1.1} max={2.2} step={0.05} value={[s.lineHeight]} onValueChange={([v]) => set("lineHeight", v ?? s.lineHeight)} />
            </div>
          </section>

          {graphicTemplate && activeTemplate.extraTexts?.length ? (
            <section className="space-y-3 rounded-xl border border-border bg-card p-5">
              {activeTemplate.extraTexts.map((t) => (
                <div key={t.id} className="space-y-2">
                  <Label htmlFor={`extra-${t.id}`}>{t.label}</Label>
                  <Input id={`extra-${t.id}`} dir="rtl" value={s.extras[t.id] ?? t.sample} onChange={(e) => setS((c) => ({ ...c, extras: { ...c.extras, [t.id]: e.target.value } }))} />
                </div>
              ))}
            </section>
          ) : null}

          <section className="space-y-3 rounded-xl border border-border bg-card p-5">
            <h2 className="font-semibold">تصنيف الصورة <span className="text-xs font-normal text-muted-foreground">(اختياري)</span></h2>
            <div className="grid grid-cols-2 gap-2">
              {([["ai", "مولّد بالذكاء الاصطناعي", Sparkles], ["archive", "صورة أرشيفية", Archive]] as const).map(([id, label, Icon]) => (
                <Button key={id} type="button" variant="outline" aria-pressed={s.tag === id} className={cn("h-auto whitespace-normal py-2 text-xs", s.tag === id && "border-primary bg-primary/15 text-foreground")} onClick={() => set("tag", s.tag === id ? null : id)}>
                  <Icon className="size-4 shrink-0" /> {label}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">تظهر علامة صغيرة أعلى يسار الصورة. اضغط الخيار مرة أخرى لإلغائه.</p>
          </section>

          {photoEditable && (
            <section className="space-y-3 rounded-xl border border-border bg-card p-5">
              <h2 className="font-semibold">الصورة</h2>
              <Label htmlFor="photo-description">وصف الصورة المطلوبة</Label>
              <Textarea id="photo-description" rows={3} dir="rtl" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="مثال: مؤتمر صحفي في قاعة رسمية مع أعلام وميكروفونات، إضاءة طبيعية…" />
              <Button className="w-full bg-gradient-primary" disabled={gen.isPending || description.trim().length < 5} onClick={() => gen.mutate()}>
                <Sparkles className="size-4" /> {gen.isPending ? "جارٍ توليد الصورة… قد يستغرق دقيقة" : generatedOnce ? "إعادة توليد الصورة من الوصف" : "توليد صورة من الوصف"}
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
          )}

          <Button className="w-full" size="lg" onClick={exportPng}><Download className="size-4" /> تصدير PNG ({activeTemplate.output.w}×{activeTemplate.output.h})</Button>
          <p className="text-xs text-muted-foreground">
            {graphicTemplate
              ? "الخلفية المنقطة وشارة «عاجل» واللوحة الحمراء والتذييل وأيقونات التواصل طبقات ثابتة؛ يتغير العنوان فقط."
              : "الشعار وشارة «عاجل» واللوحة الحمراء والتذييل طبقات ثابتة لا تتغير؛ تتغير الصورة والعنوان فقط."}
          </p>
        </aside>
      </div>
    </>
  );
}
