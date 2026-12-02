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
    .select("id, code, name, course_count, price_cents, active")
    .eq("code", code)
    .maybeSingle();
  return data && data.active ? data : null;
}

/** Plans with the price of their bundle from the database (Back office › Bundles).
 *  Falls back to the static price if the database is not reachable. */
export async function withLivePrices(plans: readonly Plan[]): Promise<Plan[]> {
  if (!serviceRoleConfigured) return [...plans];
  const { data } = await createAdminClient().from("bundles").select("code, price_cents");
  const price = new Map((data ?? []).map((b) => [b.code as string, b.price_cents as number]));
  return plans.map((p) => {
    const live = price.get(PLAN_TO_BUNDLE[p.slug] ?? "");
    return live ? { ...p, priceCents: live } : p;
  });
}
