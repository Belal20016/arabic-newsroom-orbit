import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertTeamMember } from "./team.server";

const Input = z.object({ description: z.string().trim().min(5).max(1000) });

/** Generates only an editorial photograph from a written description; the template layers are drawn in the browser. */
export const generateNewsPhoto = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => Input.parse(d))
  .handler(async ({ data, context }) => {
    await assertTeamMember(context.supabase);
    const { generateImage, GatewayError } = await import("@lovable.dev/ai-gateway");
    const prompt = [
      "A realistic, professional editorial news photograph of the following scene (description may be in Arabic):",
      `"${data.description}"`,
      "Photojournalism style, natural light, sharp focus, believable real-world scene, landscape framing with the main subject in the upper-middle of the frame.",
      "Do not depict identifiable real public figures; use generic people, places or symbolic objects instead.",
      "Absolutely no text, letters, captions, logos, watermarks, banners, borders, frames or graphic overlays of any kind.",
    ].join("\n");
    try {
      const res = await generateImage({ model: "openai/gpt-image-2.5-sunburst", prompt, size: "1536x1024", quality: "high", output_format: "jpeg" });
      const b64 = res.data?.[0]?.b64_json;
      if (!b64) return { ok: false as const, error: "لم تُرجع الخدمة أي صورة. حاول مرة أخرى." };
      return { ok: true as const, dataUrl: `data:image/jpeg;base64,${b64}` };
    } catch (e) {
      console.error("news photo error", e);
      if (e instanceof GatewayError && e.httpStatus === 429) return { ok: false as const, error: "ضغط كبير على الخدمة حالياً، حاول بعد قليل." };
      if (e instanceof GatewayError && e.httpStatus === 402) return { ok: false as const, error: "نفد رصيد الذكاء الاصطناعي في مساحة العمل." };
      return { ok: false as const, error: "تعذّر توليد الصورة الآن. حاول مرة أخرى." };
    }
  });
