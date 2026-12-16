"use server";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireAffiliate } from "./auth";
import { isAuthnetBlocked } from "./settings";
import { createAdminClient } from "./supabase/admin";

export type LinkState = { error?: string; ok?: boolean } | null;

/** Affiliate creates a payment link for an offer the admin allowed them. Price comes from the catalog. */
export async function createPartnerLink(_: LinkState, form: FormData): Promise<LinkState> {
  const user = await requireAffiliate();
  const db = createAdminClient();
  const { data: aff } = await db.from("affiliates").select("id, status, allowed_bundle_ids, allowed_course_ids, provider").eq("user_id", user.id).maybeSingle();
  if (!aff || aff.status !== "active") return { error: "Your partner account is not active." };
  const offer = String(form.get("offer") ?? "");
  const days = Number(form.get("days") ?? 0);
  const [kind, id] = offer.split(":");
  let row: { bundle_id?: string; course_id?: string; amount_cents: number };
  if (kind === "bundle" && (aff.allowed_bundle_ids as string[]).includes(id)) {
    const { data: b } = await db.from("bundles").select("id, price_cents, active").eq("id", id).maybeSingle();
    if (!b?.active) return { error: "This offer is not available." };
    row = { bundle_id: b.id, amount_cents: b.price_cents };
  } else if (kind === "course" && (aff.allowed_course_ids as string[]).includes(id)) {
    const { data: c } = await db.from("courses").select("id, price_cents, active").eq("id", id).maybeSingle();
    if (!c?.active) return { error: "This offer is not available." };
    row = { course_id: c.id, amount_cents: c.price_cents };
  } else {
    return { error: "You are not allowed to sell this offer." };
  }
  const expires_at = [1, 7, 30].includes(days) ? new Date(Date.now() + days * 864e5).toISOString() : null;
  const { data: link, error } = await db.from("payment_links").insert({ ...row, affiliate_id: aff.id, created_by: user.id, expires_at, provider: aff.provider === "shopify" || (await isAuthnetBlocked()) ? "shopify" : "authnet" }).select("id").single();
  if (error) return { error: "Could not create the link." };
  await audit(user, "payment_link.create", { type: "payment_link", id: link.id }, null, { ...row, expires_at });
  revalidatePath("/partners/links/");
  return { ok: true };
}
