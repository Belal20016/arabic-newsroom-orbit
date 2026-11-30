import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertTeamMember } from "./team.server";

const Input = z.object({
  task: z.enum(["captions", "headlines", "summary", "rewrite", "hashtags", "proofread"]),
  text: z.string().trim().min(10).max(8000),
  tone: z.enum(["neutral", "urgent", "engaging", "formal"]),
  platform: z.enum(["facebook", "instagram", "x", "telegram", "all"]),
});

const TASKS = {
  captions: "اكتب نصوص منشورات جاهزة للنشر لكل منصة مطلوبة، مع احترام حد إكس 280 حرفاً، وافصل كل منصة بعنوان واضح.",
  headlines: "اقترح 5 عناوين إخبارية قصيرة وقوية، كل عنوان في سطر مرقّم.",
  summary: "لخّص الخبر في 3 نقاط موجزة ثم جملة ختامية واحدة.",
  rewrite: "أعد صياغة النص بأسلوب صحفي واضح دون تغيير الحقائق.",
  hashtags: "اقترح من 6 إلى 10 وسوم (هاشتاغ) عربية وإنجليزية مناسبة، في سطر واحد.",
  proofread: "دقّق النص لغوياً وإملائياً، وأعد النص المصحّح ثم قائمة قصيرة بأهم التصحيحات.",
} as const;

const TONES = { neutral: "محايد وموضوعي", urgent: "عاجل ومباشر", engaging: "جذاب وتفاعلي", formal: "رسمي" } as const;
const PLATFORM = { facebook: "فيسبوك", instagram: "إنستغرام", x: "إكس", telegram: "تيليغرام", all: "فيسبوك وإنستغرام وإكس وتيليغرام" } as const;

export const runAssistant = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data, context }) => {
    await assertTeamMember(context.supabase);
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions:
          "أنت محرر رقمي في غرفة أخبار عربية (عربي 365). اكتب بالعربية الفصحى الواضحة. لا تخترع حقائق أو أرقاماً أو أسماء غير موجودة في النص. لا تستخدم تنسيق Markdown الثقيل؛ نص عادي مع أسطر.",
        input: `المهمة: ${TASKS[data.task]}\nالمنصة: ${PLATFORM[data.platform]}\nالأسلوب: ${TONES[data.tone]}\n\nالنص:\n${data.text}`,
      });
      const text = JSON.stringify(res.output ?? []).length ? extractText(res.output) : "";
      if (!text.trim()) return { ok: false as const, error: "لم يُرجع المساعد أي نص. حاول مرة أخرى." };
      return { ok: true as const, text: text.trim() };
    } catch (e) {
      console.error("assistant error", e);
      if (e instanceof GatewayError && e.httpStatus === 429) return { ok: false as const, error: "ضغط كبير على المساعد حالياً، حاول بعد قليل." };
      if (e instanceof GatewayError && e.httpStatus === 402) return { ok: false as const, error: "نفد رصيد الذكاء الاصطناعي في مساحة العمل." };
      return { ok: false as const, error: "تعذّر تشغيل المساعد الآن. حاول مرة أخرى." };
    }
  });

function extractText(output: unknown): string {
  if (!Array.isArray(output)) return "";
  const parts: string[] = [];
  for (const item of output as Array<{ type?: string; content?: Array<{ type?: string; text?: string }> }>) {
    if (item.type !== "message" || !Array.isArray(item.content)) continue;
    for (const c of item.content) if (c.type === "output_text" && typeof c.text === "string") parts.push(c.text);
  }
  return parts.join("\n");
}
