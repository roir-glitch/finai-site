import type { Category, CategorySlug } from "./types";

// Names and slugs from the live site (/product-category/<slug>/).
// Tints: first four from docs/DESIGN.md; the other four picked from the same family
// (contrast verified in src/content/content.test.ts).
export const categories: readonly Category[] = [
  { slug: "ai-creativity", name: "AI Creativity", tint: "#fdeef6", ink: "#8a1f5c" },
  { slug: "ai-ethics", name: "AI Ethics", tint: "#eef0f7", ink: "#2f3a6b" },
  { slug: "ai-for-business", name: "AI for Business", tint: "#eef4e8", ink: "#2f5a1b" },
  { slug: "ai-fundamentals", name: "AI Fundamentals", tint: "#f4ecfb", ink: "#5b2a86" },
  { slug: "automation", name: "Automation", tint: "#e8f1fd", ink: "#0b4a8f" },
  { slug: "data-science", name: "Data Science", tint: "#e6f4f4", ink: "#0f5257" },
  { slug: "machine-learning", name: "Machine Learning", tint: "#fbefe9", ink: "#8a2f12" },
  { slug: "prompt-engineering", name: "Prompt Engineering", tint: "#fdf1e6", ink: "#8a4a0f" },
];

export function getCategory(slug: CategorySlug): Category {
  const c = categories.find((x) => x.slug === slug);
  if (!c) throw new Error(`Unknown category: ${slug}`);
  return c;
}
