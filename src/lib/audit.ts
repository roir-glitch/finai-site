import "server-only";
import type { SessionUser } from "./auth";
import { createAdminClient } from "./supabase/admin";

export async function audit(
  actor: Pick<SessionUser, "id" | "email"> | null,
  action: string,
  target: { type?: string; id?: string } = {},
  before?: unknown,
  after?: unknown,
) {
  await createAdminClient()
    .from("audit_log")
    .insert({
      actor_id: actor?.id ?? null,
      actor_email: actor?.email ?? "system",
      action,
      target_type: target.type ?? null,
      target_id: target.id ?? null,
      before: before ?? null,
      after: after ?? null,
    });
}
