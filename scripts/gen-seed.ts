// Generates supabase/migrations/0002_seed.sql from src/content (courses, categories)
// and the four bundles in docs/SPEC.md §2. Run: node --experimental-strip-types scripts/gen-seed.ts
import { writeFileSync } from "node:fs";
import { categories } from "../src/content/categories.ts";
import { courses } from "../src/content/courses.ts";

const q = (s: string | null | undefined) => (s == null ? "null" : `'${s.replace(/'/g, "''")}'`);

const lines: string[] = [
  "-- Seed data generated from src/content by scripts/gen-seed.ts. Do not edit by hand.",
  "-- Bundle contents are intentionally EMPTY (docs/OPEN-ITEMS.md #1): set them in the back office.",
  "",
];
categories.forEach((c, i) => {
  lines.push(
    `insert into public.categories (slug, name, tint, ink, sort) values (${q(c.slug)}, ${q(c.name)}, ${q(c.tint)}, ${q(c.ink)}, ${i}) on conflict (slug) do nothing;`,
  );
});
lines.push("");
courses.forEach((c, i) => {
  lines.push(
    `insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) ` +
      `select ${q(c.slug)}, ${q(c.title)}, id, ${q(c.level)}, ${c.pages}, ${c.priceCents}, ${c.regularPriceCents}, ${q(c.saleLabel)}, ${q(c.description)}, ${i} ` +
      `from public.categories where slug = ${q(c.category)} on conflict (slug) do nothing;`,
  );
});
lines.push("");
const bundles = [
  ["B3", "Starter – 3 courses", 3, 25000],
  ["B5", "Professional – 5 courses", 5, 40000],
  ["B7", "Enterprise – 7 courses", 7, 100000],
  ["B15", "Ultimate – 15 courses", 15, 150000],
] as const;
for (const [code, name, count, cents] of bundles) {
  lines.push(
    `insert into public.bundles (code, name, course_count, price_cents) values (${q(code)}, ${q(name)}, ${count}, ${cents}) on conflict (code) do nothing;`,
  );
}
writeFileSync(new URL("../supabase/migrations/0002_seed.sql", import.meta.url), lines.join("\n") + "\n");
console.log(`seed: ${categories.length} categories, ${courses.length} courses, ${bundles.length} bundles`);
