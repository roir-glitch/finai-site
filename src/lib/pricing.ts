import "server-only";
import { createAdminClient } from "./supabase/admin";

// Server-side price computation. The client never sends a price.

export interface PricedItem {
  kind: "course" | "bundle";
  courseId: string | null;
  bundleId: string | null;
  courseIds: string[];
  amountCents: number;
  description: string;
}

export class PricingError extends Error {}

export async function priceCourse(slug: string): Promise<PricedItem> {
  const db = createAdminClient();
  const { data: c } = await db.from("courses").select("id, title, price_cents, active").eq("slug", slug).maybeSingle();
  if (!c || !c.active) throw new PricingError("This course is not available.");
  return { kind: "course", courseId: c.id, bundleId: null, courseIds: [c.id], amountCents: c.price_cents, description: c.title };
}

/** Mini course (Afik, 2026-12-21): a short paid introduction, sold on its own at its own price. */
export async function priceMini(slug: string): Promise<PricedItem> {
  const db = createAdminClient();
  const { data: c } = await db.from("courses").select("id, title, price_cents, active, kind").eq("slug", slug).maybeSingle();
  if (!c || !c.active || c.kind !== "mini") throw new PricingError("This mini course is not available.");
  return { kind: "course", courseId: c.id, bundleId: null, courseIds: [c.id], amountCents: c.price_cents, description: `${c.title} (mini course)` };
}

/** Bundle = customer picks exactly course_count distinct active courses (owner decision 2026-11-29). */
export async function priceBundle(code: string, courseIds: string[]): Promise<PricedItem> {
  const db = createAdminClient();
  const { data: b } = await db.from("bundles").select("id, name, code, course_count, price_cents, active").eq("code", code).maybeSingle();
  if (!b || !b.active) throw new PricingError("This bundle is not available.");
  const unique = [...new Set(courseIds)];
  if (unique.length !== b.course_count) throw new PricingError(`Please choose exactly ${b.course_count} courses.`);
  const { data: rows } = await db.from("courses").select("id").in("id", unique).eq("active", true).eq("kind", "full");
  if ((rows?.length ?? 0) !== unique.length) throw new PricingError("One of the chosen courses is not available.");
  return { kind: "bundle", courseId: null, bundleId: b.id, courseIds: unique, amountCents: b.price_cents, description: `${b.name} (${b.course_count} courses)` };
}
