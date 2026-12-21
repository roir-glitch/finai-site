import "server-only";
import type { PickableCourse } from "@/components/checkout/CheckoutForm";
import { PLAN_TO_BUNDLE } from "@/content/plans";
import type { Plan } from "@/content/types";
import { serviceRoleConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";

/** Active courses for the bundle picker (public catalog data only). */
export async function pickableCourses(): Promise<PickableCourse[]> {
  if (!serviceRoleConfigured) return [];
  const { data } = await createAdminClient()
    .from("courses")
    .select("id, title, sort, categories(name, sort)")
    .eq("active", true)
    .eq("kind", "full") // mini courses are sold on their own, never in bundles
    .order("sort");
  return (data ?? []).map((c) => ({
    id: c.id,
    title: c.title,
    categoryName: (c.categories as unknown as { name: string } | null)?.name ?? "Other",
  }));
}

export async function getBundle(code: string) {
  if (!serviceRoleConfigured) return null;
  const { data } = await createAdminClient()
    .from("bundles")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  return data && data.active ? data : null;
}

/** Plans with the price of their bundle from the database (Back office › Bundles).
 *  Falls back to the static price if the database is not reachable. */
export async function withLivePrices(plans: readonly Plan[]): Promise<Plan[]> {
  if (!serviceRoleConfigured) return [...plans];
  const db = createAdminClient();
  type Row = { code: string; price_cents: number; regular_price_cents?: number | null; discount_percent?: number | null };
  const full = await db.from("bundles").select("code, price_cents, regular_price_cents, discount_percent");
  // Before migration 0005 the discount columns do not exist: use the live price only.
  const { data } = full.error ? await db.from("bundles").select("code, price_cents") : full;
  const rows = new Map(((data ?? []) as Row[]).map((b) => [b.code, b]));
  return plans.map((p) => {
    const b = rows.get(PLAN_TO_BUNDLE[p.slug] ?? "");
    if (!b?.price_cents) return p;
    if (!("regular_price_cents" in b)) return { ...p, priceCents: b.price_cents };
    return {
      ...p,
      priceCents: b.price_cents,
      regularPriceCents: b.regular_price_cents ?? b.price_cents,
      discountPercent: b.discount_percent ?? 0,
    };
  });
}
