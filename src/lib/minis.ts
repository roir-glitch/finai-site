import "server-only";
import { serviceRoleConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";

// Mini courses (Afik, 2026-12-21): short paid introductions to the full courses, sold one at a time.
// Public catalogue data only (titles, prices, lesson titles) – never lesson content.

export interface Mini {
  id: string;
  slug: string;
  title: string;
  level: string;
  description: string;
  priceCents: number;
  regularPriceCents: number;
  lessonCount: number;
  parent: { slug: string; title: string } | null;
  category: { name: string; tint: string; ink: string } | null;
}

export interface MiniLesson {
  number: number;
  title: string;
  moduleTitle: string;
}

type Row = {
  id: string;
  slug: string;
  title: string;
  level: string;
  description: string;
  price_cents: number;
  regular_price_cents: number;
  parent_course_id: string | null;
  categories: { name: string; tint: string; ink: string } | null;
};

// Parents are read separately: a self-referencing embed is ambiguous for the API.
const SELECT = "id, slug, title, level, description, price_cents, regular_price_cents, sort, parent_course_id, categories(name, tint, ink)";

async function parents(rows: Row[]): Promise<Map<string, { slug: string; title: string }>> {
  const ids = [...new Set(rows.map((r) => r.parent_course_id).filter((x): x is string => Boolean(x)))];
  const m = new Map<string, { slug: string; title: string }>();
  if (!ids.length) return m;
  const { data } = await createAdminClient().from("courses").select("id, slug, title").in("id", ids);
  for (const p of data ?? []) m.set(p.id, { slug: p.slug, title: p.title });
  return m;
}

async function lessonCounts(ids: string[]): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  if (!ids.length) return m;
  const { data } = await createAdminClient().from("lessons").select("course_id").in("course_id", ids).eq("status", "published");
  for (const l of data ?? []) m.set(l.course_id, (m.get(l.course_id) ?? 0) + 1);
  return m;
}

function toMini(r: Row, count: number, parent: { slug: string; title: string } | null): Mini {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    level: r.level,
    description: r.description,
    priceCents: r.price_cents,
    regularPriceCents: r.regular_price_cents,
    lessonCount: count,
    parent,
    category: r.categories,
  };
}

/** Mini courses on sale, in catalogue order. */
export async function listMinis(): Promise<Mini[]> {
  if (!serviceRoleConfigured) return [];
  const { data, error } = await createAdminClient().from("courses").select(SELECT).eq("kind", "mini").eq("active", true).order("sort");
  if (error || !data) return [];
  const rows = data as unknown as Row[];
  const [counts, ps] = await Promise.all([lessonCounts(rows.map((r) => r.id)), parents(rows)]);
  return rows.map((r) => toMini(r, counts.get(r.id) ?? 0, ps.get(r.parent_course_id ?? "") ?? null)).filter((m) => m.lessonCount > 0);
}

export async function getMini(slug: string): Promise<{ mini: Mini; lessons: MiniLesson[] } | null> {
  if (!serviceRoleConfigured) return null;
  const db = createAdminClient();
  const { data } = await db.from("courses").select(SELECT).eq("slug", slug).eq("kind", "mini").eq("active", true).maybeSingle();
  if (!data) return null;
  const r = data as unknown as Row;
  const { data: ls } = await db
    .from("lessons")
    .select("number, title, module_title")
    .eq("course_id", r.id)
    .eq("status", "published")
    .order("number");
  const lessons = (ls ?? []).map((l) => ({ number: l.number, title: l.title, moduleTitle: l.module_title }));
  if (!lessons.length) return null;
  const ps = await parents([r]);
  return { mini: toMini(r, lessons.length, ps.get(r.parent_course_id ?? "") ?? null), lessons };
}

/** The mini course that introduces a full course, if one is on sale. */
export async function miniForParent(parentSlug: string): Promise<Mini | null> {
  const all = await listMinis();
  return all.find((m) => m.parent?.slug === parentSlug) ?? null;
}
