// Content types. All copy comes from the live site https://finaisolutions.co (read-only, fetched 2026-11-25).

export type Level = "Beginner" | "Intermediate" | "Advanced";

export const LEVELS: readonly Level[] = ["Beginner", "Intermediate", "Advanced"] as const;

export type CategorySlug =
  | "ai-creativity"
  | "ai-ethics"
  | "ai-for-business"
  | "ai-fundamentals"
  | "automation"
  | "data-science"
  | "machine-learning"
  | "prompt-engineering";

export interface Category {
  slug: CategorySlug;
  name: string;
  /** Cover tile background (docs/DESIGN.md). */
  tint: string;
  /** Label text colour on the tint; must pass 4.5:1. */
  ink: string;
}

export interface Course {
  slug: string;
  title: string;
  category: CategorySlug;
  level: Level;
  pages: number;
  /** Current (sale) price in USD cents. */
  priceCents: number;
  /** Original price in USD cents (shown struck through). */
  regularPriceCents: number;
  /** Sale badge exactly as shown on the live product page. */
  saleLabel: string;
  description: string;
}

export interface Plan {
  slug: string;
  /** Small label above the name on /pricing (live: Foundation / Mastery / Ascension). */
  tier: string;
  name: string;
  description: string;
  priceCents: number;
  regularPriceCents: number;
  /** Discount label on /pricing ("-20% OFF"); 0 = no label. Editable in Back office › Bundles. */
  discountPercent: number;
  featured: boolean;
  cta: string;
}
