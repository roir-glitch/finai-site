import type { Plan } from "./types";

// Pricing plans exactly as shown on the live site.
// NOTE: the live Home pricing section and the live /pricing/ page list different
// feature bullets (e.g. "8 Advanced AI eBooks" vs "5 Advanced AI eBooks").
// docs/SPEC.md §1: content mismatches on the current site are accepted as they are,
// so each page reproduces its own live copy.

export const plans: readonly Plan[] = [
  {
    slug: "starter",
    tier: "Foundation",
    name: "Starter",
    description: "Perfect for getting started with AI fundamentals.",
    priceCents: 25000,
    regularPriceCents: 30000,
    featured: false,
    cta: "Get Started",
  },
  {
    slug: "professional",
    tier: "Mastery",
    name: "Professional",
    description: "Comprehensive AI mastery for professionals.",
    priceCents: 40000,
    regularPriceCents: 48000,
    featured: true,
    cta: "Get Professional",
  },
  {
    slug: "enterprise",
    tier: "Ascension",
    name: "Enterprise",
    description: "Complete library for teams and organizations.",
    priceCents: 100000,
    regularPriceCents: 120000,
    featured: false,
    cta: "Get Enterprise",
  },
];

/** Feature bullets on the live Home page pricing section. */
export const homePlanFeatures: Record<string, readonly string[]> = {
  starter: ["3 Core AI eBooks", "Beginner-friendly guides", "Email support"],
  professional: ["8 Advanced AI eBooks", "Hands-on projects", "Priority support", "Future updates included"],
  enterprise: ["All 16+ AI eBooks", "Team license (up to 10)", "Dedicated support", "Custom consultation session"],
};

/** Feature bullets on the live /pricing/ page. */
export const pricingPageFeatures: Record<string, readonly string[]> = {
  starter: ["3 Core AI eBooks", "Beginner-friendly guides", "Email support", "180-day refund guarantee"],
  professional: [
    "5 Advanced AI eBooks",
    "Hands-on projects",
    "Priority support",
    "Future updates included",
    "180-day refund guarantee",
  ],
  enterprise: [
    "All 8 AI eBooks",
    "Team license (up to 10 seats)",
    "Dedicated support channel",
    "Custom consultation session",
    "Free future updates",
    "180-day refund guarantee",
  ],
};

export const pricingPageCopy = {
  eyebrow: "Pricing",
  title: "Invest in Intelligence.",
  lead: "Every plan includes our 180-day money-back guarantee. Zero risk, maximum upside.",
  discountLabel: "-20% OFF",
  paymentNote: "One-time payment",
  popularLabel: "Most Popular",
  guaranteeTitle: "180-Day Money-Back Guarantee",
  guaranteeText:
    "We stand behind every word. If our content doesn't transform your understanding of AI within 180 days, simply email us at support@finaisolutions.co for a 100% refund. No questions asked.",
} as const;

export function getPlan(slug: string): Plan | undefined {
  return plans.find((p) => p.slug === slug);
}

/** Pricing-page plan → the bundle it sells (Afik, 2026-12-02). The price shown comes from
 *  that bundle in the database, so it is edited in Back office › Bundles. */
export const PLAN_TO_BUNDLE: Record<string, string> = { starter: "B3", professional: "B5", enterprise: "B7" };
