import "server-only";
import type { createAdminClient } from "./supabase/admin";

// Orders list filters, shared by Back office › Orders and its Excel export so both show the same rows.
export type OrderFilters = { status?: string; processor?: string; source?: string; affiliate?: string; from?: string; to?: string };

export const PROCESSOR: Record<string, string> = { authnet: "Authorize.Net", shopify: "Shopify" };
export const SOURCE: Record<string, string> = { site: "Site", payment_link: "Payment link", payment_links_system: "Payment-links system" };

export function ordersQuery(db: ReturnType<typeof createAdminClient>, f: OrderFilters) {
  let q = db.from("orders").select("*, affiliates(name), bundles(name), courses(title)").order("created_at", { ascending: false });
  if (f.status) q = q.eq("status", f.status);
  if (f.processor && PROCESSOR[f.processor]) q = q.eq("provider", f.processor);
  if (f.source) q = q.eq("source", f.source);
  if (f.affiliate) q = q.eq("affiliate_id", f.affiliate);
  if (f.from) q = q.gte("created_at", f.from);
  if (f.to) q = q.lt("created_at", `${f.to}T23:59:59Z`);
  return q;
}
