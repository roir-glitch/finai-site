// Site-wide copy and company details, exactly as shown on the live site footer and pages.

export const company = {
  brand: "FINAI.",
  legalName: "FINAI SOLUTIONS LLC",
  companyNumber: "41-4504676", // Afik, 2026-12-02 (shown on invoices)
  tagline: "FINAI SOLUTIONS LLC — Empowering individuals and organizations to master artificial intelligence across every domain.",
  addressLine1: "1409 Rock Quarry Rd",
  addressLine2: "Louisa, VA 23093",
  email: "support@finaisolutions.co",
  copyright: "© 2026 FINAI SOLUTIONS LLC. All rights reserved.",
  region: "Virginia, United States",
} as const;

export const mainNav = [
  { href: "/", label: "Home" },
  { href: "/courses/", label: "Courses" },
  { href: "/mini-courses/", label: "Mini courses" },
  { href: "/pricing/", label: "Pricing" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
] as const;

export const legalNav = [
  { href: "/terms-conditions/", label: "Terms & Conditions" },
  { href: "/privacy-policy/", label: "Privacy Policy" },
  { href: "/refund-policy/", label: "Refund Policy" },
] as const;

/** Band shown above the footer on every live page. */
export const guaranteeBand = {
  title: "180-Day 100% Ascension Guarantee.",
  text: "Not satisfied? Email us for a full refund. No questions asked.",
  cta: "Contact Us",
} as const;

export const homeCopy = {
  hero: {
    eyebrow: "The Intelligence Portal",
    title: "Master in AI.",
    lead: "Navigate the full spectrum of artificial intelligence. From foundational models to real-world applications — gain mastery that transforms how you think, create, and lead.",
    primaryCta: "Begin Your Ascension",
    secondaryCta: "Our Mission",
  },
  // Figures from the live home page. Not shown: Afik removed them (2026-12-02).
  stats: [
    { value: "12+", label: "AI Domains Covered" },
    { value: "50+", label: "Guided Projects" },
    { value: "2,400+", label: "Pages of Knowledge" },
    { value: "98%", label: "Success Rate" },
  ],
  why: {
    eyebrow: "Why Us",
    title: "The Difference.",
    lead: "We don't just teach AI — we architect the thinking patterns that allow you to wield it across any domain.",
    features: [
      {
        icon: "book",
        title: "Deep-Dive Curriculum",
        text: "Comprehensive guides that go beyond surface-level explanations into actionable AI mastery.",
      },
      {
        icon: "bolt",
        title: "Instantly Applicable",
        text: "Every course is built around real-world use cases you can apply as soon as you finish a lesson.",
      },
      {
        icon: "shield",
        title: "180-Day Guarantee",
        text: "Full refund within 180 days. We believe in our content so deeply, the risk is entirely on us.",
      },
      {
        icon: "people",
        title: "Built for Everyone",
        text: "From beginners exploring AI to professionals optimizing workflows — there's a path for you.",
      },
      {
        icon: "target",
        title: "Precision Content",
        text: "No filler, no fluff. Each page delivers concentrated value designed for maximum retention.",
      },
      {
        icon: "trend",
        title: "Future-Ready Skills",
        text: "Stay ahead of the curve with content that evolves alongside the AI landscape.",
      },
    ],
  },
  library: { eyebrow: "Featured", title: "Intelligence Library.", viewAll: "View all 16" },
  pricing: {
    eyebrow: "Pricing",
    title: "Choose Your Path.",
    lead: "All plans include our 180-day money-back guarantee.",
  },
  // Testimonials ("Voices of Mastery") intentionally NOT copied: docs/OPEN-ITEMS.md #3.
} as const;
