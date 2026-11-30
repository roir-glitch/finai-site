import "server-only";
import { createAdminClient } from "./supabase/admin";

// Notification layer (docs/SPEC.md §8). Transport is MOCK for now: every message is
// written to email_log and visible in the back office. Mailgun plugs in here later.

export type Template =
  | "purchase_confirmation"
  | "access_ready"
  | "refund_confirmation"
  | "payment_failed"
  | "affiliate_new_transaction"
  | "admin_alert"
  | "marketing";

export async function sendEmail(to: string, template: Template, subject: string, body: string) {
  await createAdminClient().from("email_log").insert({ to_email: to, template, subject, body, transport: "mock" });
}
