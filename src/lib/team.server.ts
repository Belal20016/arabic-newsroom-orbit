import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Every server function must call this: signed-in users outside team_members are rejected.
export async function assertTeamMember(supabase: SupabaseClient<Database>, opts: { admin?: boolean } = {}) {
  const { data, error } = await supabase.rpc(opts.admin ? "is_admin" : "is_team_member");
  if (error || data !== true) throw new Error(opts.admin ? "Forbidden: admins only" : "Forbidden: team members only");
}
