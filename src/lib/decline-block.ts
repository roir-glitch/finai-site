import "server-only";
import { reconcileOrder } from "./payments";
import { createAdminClient } from "./supabase/admin";

// Decline limit (Afik, 2026-12-08): an email with 2 declined payments in the last 24 hours cannot
// open a new payment page (site or payment link, both processors) until those declines are older
// than 24 hours, or until an admin releases it in Back office › Blocked. Shopify does not report
// declines to the site, so only Authorize.Net declines are counted.
export const DECLINE_LIMIT = 2;
export const BLOCK_MS = 24 * 3600 * 1000;
const RELEASES_KEY = "decline_releases";

/** Pure rule: declines (newest first, ISO times) → blocked until when, or null. */
export function blockedUntil(declineTimes: string[], now: number, releasedAt?: string | null): Date | null {
  const since = Math.max(now - BLOCK_MS, releasedAt ? Date.parse(releasedAt) : 0);
  const recent = declineTimes.map((t) => Date.parse(t)).filter((t) => t >= since).sort((a, b) => b - a);
  if (recent.length < DECLINE_LIMIT) return null;
  // Blocked while DECLINE_LIMIT declines remain inside the 24-hour window.
  return new Date(recent[DECLINE_LIMIT - 1] + BLOCK_MS);
}

async function releases(): Promise<Record<string, string>> {
  const { data } = await createAdminClient().from("site_settings").select("value").eq("key", RELEASES_KEY).maybeSingle();
  return (data?.value as Record<string, string> | null) ?? {};
}

/** Is this email blocked right now? Late Authorize.Net declines are checked first. */
export async function declineBlock(email: string): Promise<Date | null> {
  const db = createAdminClient();
  const e = email.trim().toLowerCase();
  const sinceIso = new Date(Date.now() - BLOCK_MS).toISOString();
  // Declines reach the site with a delay: ask Authorize.Net about this email's unpaid attempts first.
  const { data: pending } = await db.from("orders").select("ref")
    .eq("customer_email", e).eq("status", "pending").neq("provider", "shopify").gte("created_at", sinceIso)
    .order("created_at", { ascending: false }).limit(3);
  for (const p of pending ?? []) {
    try { await reconcileOrder(p.ref); } catch { /* a failed check never blocks a payment */ }
  }
  const [{ data: declined }, rel] = await Promise.all([
    // Card declines only: a Shopify "declined" order is our own failure to open its checkout.
    db.from("orders").select("created_at").eq("customer_email", e).eq("status", "declined").neq("provider", "shopify").gte("created_at", sinceIso)
      .order("created_at", { ascending: false }).limit(10),
    releases(),
  ]);
  return blockedUntil((declined ?? []).map((d) => d.created_at as string), Date.now(), rel[e]);
}

export type BlockedEmail = { email: string; declines: number; lastReason: string | null; until: Date };

/** Every email blocked right now, for Back office › Blocked. */
export async function listBlocked(): Promise<BlockedEmail[]> {
  const sinceIso = new Date(Date.now() - BLOCK_MS).toISOString();
  const [{ data }, rel] = await Promise.all([
    createAdminClient().from("orders").select("customer_email, created_at, decline_reason")
      .eq("status", "declined").neq("provider", "shopify").gte("created_at", sinceIso).order("created_at", { ascending: false }).limit(1000),
    releases(),
  ]);
  const byEmail = new Map<string, { times: string[]; reason: string | null }>();
  for (const r of data ?? []) {
    const e = String(r.customer_email).toLowerCase();
    const cur = byEmail.get(e) ?? { times: [], reason: (r.decline_reason as string | null) ?? null };
    cur.times.push(r.created_at as string);
    byEmail.set(e, cur);
  }
  const out: BlockedEmail[] = [];
  for (const [email, v] of byEmail) {
    const until = blockedUntil(v.times, Date.now(), rel[email]);
    if (until) out.push({ email, declines: v.times.length, lastReason: v.reason, until });
  }
  return out.sort((a, b) => b.until.getTime() - a.until.getTime());
}

/** Admin release: declines before this moment no longer count for this email. */
export async function releaseBlock(email: string): Promise<boolean> {
  const rel = await releases();
  const cutoff = Date.now() - 2 * BLOCK_MS;
  for (const [k, v] of Object.entries(rel)) if (Date.parse(v) < cutoff) delete rel[k];
  rel[email.trim().toLowerCase()] = new Date().toISOString();
  const { error } = await createAdminClient().from("site_settings")
    .upsert({ key: RELEASES_KEY, value: rel, updated_at: new Date().toISOString() });
  return !error;
}
