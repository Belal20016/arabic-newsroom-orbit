import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { assertTeamMember } from "./team.server";

export const getMyRole = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("team_members").select("role").eq("user_id", context.userId).maybeSingle();
    return { role: (data?.role ?? null) as "admin" | "editor" | null };
  });

export const listTeam = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertTeamMember(context.supabase, { admin: true });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: members } = await supabaseAdmin.from("team_members").select("user_id, role, created_at");
    const { data: users } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    const roles = new Map((members ?? []).map((m) => [m.user_id, m.role]));
    return (users?.users ?? []).map((u) => ({ id: u.id, email: u.email ?? "", role: (roles.get(u.id) ?? null) as string | null, lastSignIn: u.last_sign_in_at ?? null }));
  });

export const inviteMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ email: z.string().trim().email().max(255), role: z.enum(["admin", "editor"]) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertTeamMember(context.supabase, { admin: true });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase();
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
    let userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;
    if (!userId) {
      const { data: inv, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email);
      if (error || !inv.user) return { ok: false as const, error: "تعذّر إرسال الدعوة." };
      userId = inv.user.id;
    }
    const { error } = await context.supabase.from("team_members").upsert({ user_id: userId, role: data.role });
    if (error) return { ok: false as const, error: "تعذّر حفظ العضو." };
    return { ok: true as const };
  });

export const removeMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertTeamMember(context.supabase, { admin: true });
    if (data.userId === context.userId) return { ok: false as const, error: "لا يمكنك إزالة نفسك." };
    const { error } = await context.supabase.from("team_members").delete().eq("user_id", data.userId);
    return error ? { ok: false as const, error: "تعذّر الإزالة." } : { ok: true as const };
  });
