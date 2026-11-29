import "server-only";
import type { PickableCourse } from "@/components/checkout/CheckoutForm";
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
