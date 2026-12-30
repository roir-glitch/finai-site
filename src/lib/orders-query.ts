import "server-only";
import type { createAdminClient } from "./supabase/admin";

// Orders list filters, shared by Back office › Orders and its Excel export so both show the same rows.
export type OrderFilters = { q?: string; status?: string; processor?: string; source?: string; affiliate?: string; from?: string; to?: string };
export const FILTER_KEYS = ["q", "status", "processor", "source", "affiliate", "from", "to"] as const;

/**
 * PostgREST "or" filter for the search box: email, customer name, phone or Ref.
 * Characters that have a meaning in the filter syntax are dropped. Phone also matches on digits
 * only, so "4349960679" finds "+1 434-996-0679".
 */
export function searchFilter(raw: string): string | null {
  const t = raw.replace(/[,()*%\\":]/g, " ").replace(/\s+/g, " ").trim().slice(0, 100);
  if (!t) return null;
  // Values are double-quoted so spaces and dots in a name or email are read as text.
  const parts = ["customer_email", "customer_name", "customer_phone", "ref"].map((c) => `${c}.ilike."*${t}*"`);
  const digits = t.replace(/\D/g, "");
  if (digits.length >= 4) parts.push(`customer_phone_digits.like."*${digits}*"`);
  return parts.join(",");
}

export const PROCESSOR: Record<string, string> = { authnet: "Authorize.Net", shopify: "Shopify", wix: "Wix", dodo: "Dodo" };
export const SOURCE: Record<string, string> = { site: "Site", payment_link: "Payment link", payment_links_system: "Payment-links system" };

export function ordersQuery(db: ReturnType<typeof createAdminClient>, f: OrderFilters) {
  let q = db.from("orders").select("*, affiliates(name), bundles(name), courses(title), profiles(full_name)").order("created_at", { ascending: false });
  const search = f.q ? searchFilter(f.q) : null;
  if (search) q = q.or(search);
  if (f.status) q = q.eq("status", f.status);
  if (f.processor && PROCESSOR[f.processor]) q = q.eq("provider", f.processor);
  if (f.source) q = q.eq("source", f.source);
  if (f.affiliate) q = q.eq("affiliate_id", f.affiliate);
  if (f.from) q = q.gte("created_at", f.from);
  if (f.to) q = q.lt("created_at", `${f.to}T23:59:59Z`);
  return q;
}
