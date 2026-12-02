import "server-only";
import { parseCsv } from "./csv";

// Old WordPress/WooCommerce customers → access in the new site (Afik, 2026-12-02).
// Input: an orders or customers CSV export. The email column is the first header that
// contains "email"; the products column the first that contains "item" or "product".
// A cell may list several products (separated by ; | or new lines). Each product is
// matched to a course by its title; anything unmatched is reported, never guessed.

export interface ImportRow { email: string; courseIds: string[]; titles: string[]; unmatched: string[] }

const norm = (s: string) => s.toLowerCase().replace(/&amp;/g, "&").replace(/[^a-z0-9&]+/g, " ").trim();

export function planImport(csv: string, courses: { id: string; title: string }[]): { rows: ImportRow[]; error?: string } {
  const table = parseCsv(csv);
  if (table.length < 2) return { rows: [], error: "The file has no data rows." };
  const head = table[0].map((h) => h.toLowerCase());
  const ei = head.findIndex((h) => h.includes("email"));
  const pi = head.findIndex((h) => h.includes("item") || h.includes("product"));
  if (ei < 0 || pi < 0) return { rows: [], error: `Need an email column and a product/item column. Found: ${table[0].join(", ")}` };
  const byTitle = courses.map((c) => ({ ...c, key: norm(c.title) })).sort((a, b) => b.key.length - a.key.length);
  const out = new Map<string, ImportRow>();
  for (const r of table.slice(1)) {
    const email = (r[ei] ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) continue;
    const row = out.get(email) ?? { email, courseIds: [], titles: [], unmatched: [] };
    const cell = (r[pi] ?? "").replace(/&amp;/g, "&").replace(/&#0?39;|&rsquo;/g, "'");
    for (const raw of cell.split(/[;|\n]+/)) {
      const item = raw.replace(/\s*[x×]\s*\d+\s*$/i, "").trim();
      if (!item) continue;
      const hit = byTitle.find((c) => norm(item).includes(c.key));
      if (hit) {
        if (!row.courseIds.includes(hit.id)) { row.courseIds.push(hit.id); row.titles.push(hit.title); }
      } else if (!row.unmatched.includes(item)) row.unmatched.push(item);
    }
    out.set(email, row);
  }
  return { rows: [...out.values()] };
}
