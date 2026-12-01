import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { repository } from "@/lib/repository";
import { CalendarClock, Check, Copy, Film, ImagePlus, Send, Trash2, Upload, X as XIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PageHeader } from "@/components/app/PageHeader";
import { PlatformIcon } from "@/components/app/PlatformIcon";
import { RichTextEditor } from "@/components/app/RichTextEditor";
import { htmlToText, validateComposer } from "@/lib/composer";
import { PLATFORM_IDS, PLATFORMS } from "@/lib/platforms";
import { mediaQuery, postsQuery } from "@/lib/queries";
import { sanitizeHtml } from "@/lib/sanitize";
import { toLocalInput } from "@/lib/schedule";
import type { PlatformId } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/compose")({
  head: () => ({
    meta: [
      { title: "إنشاء منشور | ARABI365 STUDIO" },
      { name: "description", content: "محرر النشر متعدد المنصات." },
      { property: "og:title", content: "إنشاء منشور | ARABI365 STUDIO" },
      { property: "og:description", content: "محرر النشر متعدد المنصات." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { edit?: string } => (typeof s["edit"] === "string" && s["edit"] ? { edit: s["edit"] } : {}),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(mediaQuery), context.queryClient.ensureQueryData(postsQuery)]),
  component: Composer,
});

interface Attached { id: string; kind: "image" | "video"; url: string; name: string; local: boolean; file?: File }

const routeApi = getRouteApi("/_authenticated/compose");

function Composer() {
  const { data: library } = useSuspenseQuery(mediaQuery);
  const { data: allPosts } = useSuspenseQuery(postsQuery);
  const { edit } = routeApi.useSearch();
  const editing = edit ? allPosts.find((p) => p.id === edit) ?? null : null;
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [platforms, setPlatforms] = useState<PlatformId[]>(["facebook", "x"]);
  const [captions, setCaptions] = useState<Partial<Record<PlatformId, string>>>({});
  const [activeTab, setActiveTab] = useState<PlatformId>("facebook");
  const [media, setMedia] = useState<Attached[]>([]);
  const [mode, setMode] = useState<"now" | "scheduled">("scheduled");
  const [scheduledAt, setScheduledAt] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Every preview URL created here, released when the page closes.
  const objectUrls = useRef<string[]>([]);
  useEffect(() => () => objectUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  // Load the post being edited once, after hydration (the body is sanitized in the browser).
  const loadedId = useRef<string | null>(null);
  useEffect(() => {
    if (!editing || loadedId.current === editing.id) return;
    loadedId.current = editing.id;
    setTitle(editing.title);
    setBody(sanitizeHtml(editing.body));
    setPlatforms(editing.platforms);
    setCaptions(editing.captions);
    if (editing.platforms[0]) setActiveTab(editing.platforms[0]);
    setMedia(editing.mediaIds.flatMap((id) => {
      const m = library.find((x) => x.id === id);
      return m ? [{ id: m.id, kind: m.kind, url: m.url, name: m.name, local: false }] : [];
    }));
    setMode(editing.status === "ready" ? "now" : "scheduled");
    setScheduledAt(editing.scheduledAt ? toLocalInput(editing.scheduledAt) : "");
    setErrors([]);
  }, [editing, library]);

  useEffect(() => {
    if (!platforms.includes(activeTab) && platforms[0]) setActiveTab(platforms[0]);
  }, [platforms, activeTab]);

  const toggle = (p: PlatformId) => setPlatforms((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));

  const fillFromBody = () => {
    const text = [title, htmlToText(body)].filter(Boolean).join("\n\n");
    if (!text) { toast.info("اكتب العنوان أو نص الخبر أولاً."); return; }
    setCaptions((c) => {
      const next = { ...c };
      for (const p of platforms) next[p] = p === "x" ? text.slice(0, 280) : text;
      return next;
    });
    toast.success("تم نسخ النص إلى المنصات المختارة.");
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const accepted = Array.from(files).filter((f) => f.type.startsWith("image/") || f.type.startsWith("video/"));
    if (accepted.some((f) => f.size > 50 * 1024 * 1024)) toast.error("الحد الأقصى لحجم الملف 50 ميغابايت.");
    const items: Attached[] = accepted
      .filter((f) => f.size <= 50 * 1024 * 1024)
      .map((f, i) => ({ id: `local-${Date.now()}-${i}`, kind: f.type.startsWith("video/") ? "video" : "image", url: URL.createObjectURL(f), name: f.name, local: true, file: f }));
    objectUrls.current.push(...items.map((m) => m.url));
    setMedia((m) => [...m, ...items]);
  };

  const state = { platforms, captions, mediaCount: media.length, mode, scheduledAt };

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const save = useMutation({
    mutationFn: async (asDraft: boolean) => {
      const pending = media.filter((m) => m.local && m.file);
      const uploadedIds = pending.length ? await repository.uploadMedia(pending.map((m) => m.file as File)) : [];
      // Mark them as uploaded so a retry after a failed save doesn't upload them again.
      const saved = new Map(pending.map((m, i) => [m.id, uploadedIds[i] as string]));
      setMedia((cur) => cur.map((m) => (saved.has(m.id) ? { ...m, id: saved.get(m.id) as string, local: false } : m)));
      const libraryIds = media.filter((m) => !m.local).map((m) => m.id);
      const status = asDraft ? "draft" : mode === "now" ? "ready" : "scheduled";
      const input: import("@/lib/repository").PostInput = {
        title, body, platforms, captions, mediaIds: [...libraryIds, ...uploadedIds], status,
        scheduledAt: status === "scheduled" ? new Date(scheduledAt).toISOString() : null,
      };
      return editing ? repository.updatePost(editing.id, input) : repository.createPost(input);
    },
    onSuccess: async (post) => {
      await Promise.all(["posts", "activity", "media"].map((k) => queryClient.invalidateQueries({ queryKey: [k] })));
      toast.success(post.status === "draft" ? "تم حفظ المسودة." : post.status === "scheduled" ? "تمت جدولة المنشور وحفظه." : "تم حفظ المنشور كجاهز للنشر. النشر الفعلي يبدأ بعد ربط الحسابات الرسمية.", { duration: 6000 });
      navigate({ to: "/history" });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "تعذّر الحفظ."),
  });

  const submit = (asDraft: boolean) => {
    if (asDraft) {
      if (!title.trim() && !htmlToText(body) && platforms.every((p) => !(captions[p] ?? "").trim())) { toast.info("اكتب شيئاً قبل حفظ المسودة."); return; }
    } else {
      const errs = validateComposer(state);
      setErrors(errs);
      if (errs.length) { toast.error("راجع الملاحظات قبل المتابعة."); return; }
    }
    save.mutate(asDraft);
  };

  return (
    <>
      <PageHeader title={editing ? "تعديل منشور" : "إنشاء منشور"} description={editing ? "عدّل المنشور ثم احفظه من جديد." : "اكتب الخبر، خصّص النص لكل منصة، ثم انشر الآن أو جدوله."} />
      {edit && !editing && <p className="mb-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">المنشور المطلوب غير موجود أو ليست لديك صلاحية عليه. سيُحفظ ما تكتبه كمنشور جديد.</p>}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          <section className="space-y-4 rounded-xl border border-border bg-card p-5">
            <div className="space-y-2">
              <Label htmlFor="title">عنوان الخبر</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثال: انطلاق أعمال القمة الاقتصادية العربية" />
            </div>
            <div className="space-y-2">
              <Label>نص الخبر</Label>
              <RichTextEditor value={body} onChange={setBody} placeholder="اكتب تفاصيل الخبر هنا…" />
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 font-semibold">المنصات</h2>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {PLATFORM_IDS.map((p) => {
                const on = platforms.includes(p);
                return (
                  <button key={p} type="button" aria-pressed={on} onClick={() => toggle(p)} className={cn("relative flex items-center gap-3 rounded-lg border p-3 text-start transition-colors", on ? "border-primary bg-primary/10" : "border-border hover:bg-accent")}>
                    <PlatformIcon platform={p} />
                    <span className="text-sm font-medium">{PLATFORMS[p].name}</span>
                    {on && <Check className="absolute left-2 top-2 size-4 text-primary" />}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">الوسائط</h2>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => setPickerOpen(true)}><ImagePlus className="size-4" /> من المكتبة</Button>
                <Button variant="secondary" size="sm" asChild>
                  <label className="cursor-pointer"><Upload className="size-4" /> رفع ملف<input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} /></label>
                </Button>
              </div>
            </div>
            {media.length === 0 ? (
              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border py-10 text-sm text-muted-foreground hover:bg-accent/40" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files); }}>
                <Upload className="size-6" /> اسحب الصور أو الفيديوهات هنا
                <input type="file" accept="image/*,video/*" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
              </label>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {media.map((m) => (
                  <div key={m.id} className="group relative aspect-square overflow-hidden rounded-lg bg-muted">
                    {m.kind === "video" ? <video src={m.url} className="size-full object-cover" muted /> : <img src={m.url} alt={m.name} className="size-full object-cover" />}
                    {m.kind === "video" && <Film className="absolute bottom-1.5 right-1.5 size-4 text-foreground drop-shadow" />}
                    <button aria-label="إزالة" onClick={() => setMedia((cur) => cur.filter((x) => x.id !== m.id))} className="absolute left-1.5 top-1.5 rounded-md bg-background/80 p-1 text-foreground"><XIcon className="size-3.5" /></button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">نص كل منصة</h2>
              <Button variant="ghost" size="sm" onClick={fillFromBody}><Copy className="size-4" /> نسخ من نص الخبر</Button>
            </div>
            {platforms.length === 0 ? (
              <p className="text-sm text-muted-foreground">اختر منصة لبدء كتابة النص.</p>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap gap-2">
                  {platforms.map((p) => (
                    <button key={p} onClick={() => setActiveTab(p)} className={cn("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm", activeTab === p ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>
                      <PlatformIcon platform={p} size="sm" /> {PLATFORMS[p].name}
                    </button>
                  ))}
                </div>
                <CaptionField platform={activeTab} value={captions[activeTab] ?? ""} onChange={(v) => setCaptions((c) => ({ ...c, [activeTab]: v }))} />
              </>
            )}
          </section>
        </div>

        <aside className="space-y-6 xl:sticky xl:top-6 xl:self-start">
          <section className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 font-semibold">موعد النشر</h2>
            <div className="grid grid-cols-2 gap-2">
              {(["now", "scheduled"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={cn("flex items-center justify-center gap-2 rounded-lg border p-2.5 text-sm", mode === m ? "border-primary bg-primary/10" : "border-border")}>
                  {m === "now" ? <Send className="size-4" /> : <CalendarClock className="size-4" />}
                  {m === "now" ? "نشر فوري" : "جدولة"}
                </button>
              ))}
            </div>
            {mode === "scheduled" && (
              <div className="mt-3 space-y-2">
                <Label htmlFor="when">التاريخ والوقت</Label>
                <Input id="when" type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} dir="ltr" />
              </div>
            )}
            {errors.length > 0 && (
              <ul className="mt-4 space-y-1 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
                {errors.map((e) => <li key={e}>• {e}</li>)}
              </ul>
            )}
            <div className="mt-4 flex flex-col gap-2">
              <Button onClick={() => submit(false)} disabled={save.isPending} className="bg-gradient-primary">{save.isPending ? "جارٍ الحفظ…" : mode === "now" ? "اعتماد للنشر الفوري" : "جدولة المنشور"}</Button>
              <Button variant="secondary" disabled={save.isPending} onClick={() => submit(true)}>حفظ كمسودة</Button>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">لن يُنشر أي محتوى فعلياً قبل ربط الحسابات عبر الواجهات الرسمية.</p>
          </section>

          <Preview platforms={platforms} captions={captions} media={media} active={activeTab} onActive={setActiveTab} />
        </aside>
      </div>

      <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>اختر من مكتبة الوسائط</DialogTitle></DialogHeader>
          <div className="grid max-h-[60vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
            {library.length === 0 && <p className="col-span-full py-8 text-center text-sm text-muted-foreground">المكتبة فارغة. ارفع ملفات من صفحة مكتبة الوسائط أو من زر «رفع ملف».</p>}
            {library.map((m) => {
              const picked = media.some((x) => x.id === m.id);
              return (
                <button key={m.id} onClick={() => setMedia((cur) => (picked ? cur.filter((x) => x.id !== m.id) : [...cur, { id: m.id, kind: m.kind, url: m.url, name: m.name, local: false }]))} className={cn("relative aspect-square overflow-hidden rounded-lg border-2", picked ? "border-primary" : "border-transparent")}>
                  {m.kind === "video" ? <video src={m.url} className="size-full object-cover" muted preload="metadata" aria-label={m.name} /> : <img src={m.url} alt={m.name} loading="lazy" className="size-full object-cover" />}
                  {m.kind === "video" && <Film className="absolute bottom-1.5 right-1.5 size-4 drop-shadow" />}
                  {picked && <Check className="absolute left-1.5 top-1.5 size-5 rounded-full bg-primary p-0.5 text-primary-foreground" />}
                </button>
              );
            })}
          </div>
          <Button onClick={() => setPickerOpen(false)}>تم</Button>
        </DialogContent>
      </Dialog>
    </>
  );
}

function CaptionField({ platform, value, onChange }: { platform: PlatformId; value: string; onChange: (v: string) => void }) {
  const limit = PLATFORMS[platform].captionLimit;
  const over = value.length > limit;
  return (
    <div className="space-y-2">
      <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={6} placeholder={`نص ${PLATFORMS[platform].name}…`} aria-label={`نص ${PLATFORMS[platform].name}`} />
      <div className="flex items-center justify-between text-xs">
        <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground" onClick={() => onChange("")}><Trash2 className="size-3.5" /> مسح</button>
        <span className={cn(over ? "text-destructive" : "text-muted-foreground")} dir="ltr">{value.length} / {limit.toLocaleString("en")}</span>
      </div>
    </div>
  );
}

function Preview({ platforms, captions, media, active, onActive }: { platforms: PlatformId[]; captions: Partial<Record<PlatformId, string>>; media: Attached[]; active: PlatformId; onActive: (p: PlatformId) => void }) {
  const first = media[0];
  const text = captions[active] ?? "";
  const isIg = active === "instagram";
  const content = useMemo(() => text || "سيظهر النص هنا…", [text]);
  if (platforms.length === 0) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-semibold">معاينة</h2>
        <div className="flex gap-1">
          {platforms.map((p) => (
            <button key={p} onClick={() => onActive(p)} aria-label={`معاينة ${PLATFORMS[p].name}`} className={cn("rounded-lg p-0.5", active === p && "ring-2 ring-primary")}>
              <PlatformIcon platform={p} size="sm" />
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-hidden rounded-lg border border-border bg-background">
        <div className="flex items-center gap-2 p-3">
          <div className="flex size-8 items-center justify-center rounded-full bg-gradient-primary text-[10px] font-bold text-primary-foreground">365</div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">عربي 365</p>
            <p className="text-xs text-muted-foreground">{PLATFORMS[active].name} · الآن</p>
          </div>
        </div>
        {!isIg && <p className="whitespace-pre-wrap px-3 pb-3 text-sm">{content}</p>}
        {first && (
          <div className={cn("bg-muted", isIg ? "aspect-square" : "aspect-video")}>
            {first.kind === "video" ? <video src={first.url} className="size-full object-cover" controls /> : <img src={first.url} alt="" className="size-full object-cover" />}
          </div>
        )}
        {isIg && <p className="whitespace-pre-wrap p-3 text-sm"><span className="font-semibold">arabi365 </span>{content}</p>}
        {media.length > 1 && <p className="px-3 pb-3 text-xs text-muted-foreground">+{media.length - 1} ملفات أخرى</p>}
      </div>
    </section>
  );
}
