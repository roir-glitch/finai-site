import type { Plan } from "./types";

// Bundles sold on the site: priced by number of courses (Afik, 2026-11-29 / 2026-12-02).

export const plans: readonly Plan[] = [
  {
    slug: "starter",
    tier: "Foundation",
    name: "Starter",
    description: "Choose any 3 of our 16 courses.",
    priceCents: 25000,
    regularPriceCents: 30000,
    discountPercent: 20,
    featured: false,
    cta: "Choose 3 courses",
  },
  {
    slug: "professional",
    tier: "Mastery",
    name: "Professional",
    description: "Choose any 5 of our 16 courses.",
    priceCents: 40000,
    regularPriceCents: 48000,
    discountPercent: 20,
    featured: true,
    cta: "Choose 5 courses",
  },
  {
    slug: "enterprise",
    tier: "Ascension",
    name: "Enterprise",
    description: "Choose any 7 of our 16 courses.",
    priceCents: 100000,
    regularPriceCents: 120000,
    discountPercent: 20,
    featured: false,
    cta: "Choose 7 courses",
  },
  {
    slug: "ultimate",
    tier: "",
    name: "Ultimate",
    description: "Choose 15 of our 16 courses.",
    priceCents: 150000,
    regularPriceCents: 150000,
    discountPercent: 0,
    featured: false,
    cta: "Choose 15 courses",
  },
];

// Bundle features (Afik approved the new wording, 2026-12-02). Kept as on the live site:
// "was" prices and -20% label, support levels, 180-day guarantee. No consultation.
// Team licence: not offered until Afik decides (docs/OPEN-ITEMS.md).
const shared = [
  "A 4-question quiz after every lesson",
  "Read-along text and key points for each lesson",
  "Progress saved, pick up where you left off",
];
const guarantee = "180-day refund guarantee";
export const pricingPageFeatures: Record<string, readonly string[]> = {
  starter: ["Choose any 3 of our 16 courses", "150 narrated lessons, about 9 hours", ...shared, "Email support", guarantee],
  professional: ["Choose any 5 of our 16 courses", "250 narrated lessons, about 15 hours", "Everything in Starter", "Priority support", guarantee],
  enterprise: ["Choose any 7 of our 16 courses", "350 narrated lessons, about 21 hours", "Everything in Starter", "Dedicated support channel", guarantee],
  ultimate: ["Choose 15 of our 16 courses", "750 narrated lessons, about 45 hours", "Everything in Starter", guarantee],
};
/** Home page pricing section: same bundles; support wording as on the live Home page. */
export const homePlanFeatures: Record<string, readonly string[]> = Object.fromEntries(
  Object.entries(pricingPageFeatures).map(([k, v]) => [k, v.map((f) => (f === "Dedicated support channel" ? "Dedicated support" : f))]),
);

export const pricingPageCopy = {
  eyebrow: "Pricing",
  title: "Learn AI one short lesson at a time.",
  lead: "Choose a bundle, then pick the courses you want in it. Every course has 50 narrated video lessons of about 4 minutes, with a short quiz after each one. The more courses you choose, the less you pay per course.",
  discountLabel: "-{pct}% OFF",
  paymentNote: "One-time payment",
  popularLabel: "Most Popular",
  guaranteeTitle: "180-Day Money-Back Guarantee",
  guaranteeText:
    "We stand behind every word. If our content doesn't transform your understanding of AI within 180 days, simply email us at support@finaisolutions.co for a 100% refund. No questions asked.",
  smallPrint:
    "Prices in USD. Your invoice is emailed to you after payment. Payments are processed securely by Authorize.Net; we never see or store your card number.",
} as const;

export function getPlan(slug: string): Plan | undefined {
  return plans.find((p) => p.slug === slug);
}

/** Pricing-page plan → the bundle it sells (Afik, 2026-12-02). The price shown comes from
 *  that bundle in the database, so it is edited in Back office › Bundles. */
export const PLAN_TO_BUNDLE: Record<string, string> = { starter: "B3", professional: "B5", enterprise: "B7", ultimate: "B15" };
