import type { Course, CategorySlug } from "./types";

// The 16 courses exactly as listed on https://finaisolutions.co/courses/ and each
// /product/<slug>/ page (title, category, level, pages, prices, sale badge, description).
// Order = live catalog order (alphabetical by title).
export const courses: readonly Course[] = [
  {
    slug: "ai-automation-playbook",
    title: "AI Automation Playbook",
    category: "automation",
    level: "Beginner",
    pages: 165,
    priceCents: 1599,
    regularPriceCents: 2299,
    saleLabel: "Sale 30%",
    description: "Automate repetitive tasks and build intelligent workflows using no-code and low-code AI platforms.",
  },
  {
    slug: "ai-for-business-strategy",
    title: "AI for Business Strategy",
    category: "ai-for-business",
    level: "Intermediate",
    pages: 200,
    priceCents: 2499,
    regularPriceCents: 3599,
    saleLabel: "Sale 31%",
    description: "Transform your business operations with practical AI integration frameworks and case studies.",
  },
  {
    slug: "ai-for-healthcare-innovation",
    title: "AI for Healthcare Innovation",
    category: "ai-fundamentals",
    level: "Intermediate",
    pages: 195,
    priceCents: 1999,
    regularPriceCents: 2899,
    saleLabel: "Sale 31%",
    description: "Explore how AI is transforming diagnostics, drug discovery, patient care, and medical imaging.",
  },
  {
    slug: "ai-fundamentals-the-complete-guide",
    title: "AI Fundamentals: The Complete Guide",
    category: "ai-fundamentals",
    level: "Beginner",
    pages: 180,
    priceCents: 1499,
    regularPriceCents: 2199,
    saleLabel: "Sale 32%",
    description:
      "Master the foundational concepts of artificial intelligence — from neural networks to natural language processing.",
  },
  {
    slug: "ai-product-management",
    title: "AI Product Management",
    category: "ai-for-business",
    level: "Intermediate",
    pages: 190,
    priceCents: 2199,
    regularPriceCents: 3199,
    saleLabel: "Sale 31%",
    description: "Lead AI-powered product development with frameworks for scoping, building, and shipping ML features.",
  },
  {
    slug: "ai-powered-marketing",
    title: "AI-Powered Marketing",
    category: "ai-for-business",
    level: "Beginner",
    pages: 185,
    priceCents: 1799,
    regularPriceCents: 2599,
    saleLabel: "Sale 31%",
    description: "Leverage AI for content creation, audience targeting, personalization, and campaign optimization.",
  },
  {
    slug: "computer-vision-handbook",
    title: "Computer Vision Handbook",
    category: "machine-learning",
    level: "Advanced",
    pages: 260,
    priceCents: 2599,
    regularPriceCents: 3699,
    saleLabel: "Sale 30%",
    description:
      "From image classification to object detection — master the field of computer vision with practical projects.",
  },
  {
    slug: "creative-ai-art-music-design",
    title: "Creative AI: Art, Music & Design",
    category: "ai-creativity",
    level: "Beginner",
    pages: 175,
    priceCents: 1699,
    regularPriceCents: 2499,
    saleLabel: "Sale 32%",
    description: "Unlock AI-powered creative workflows for visual art, music composition, and graphic design.",
  },
  {
    slug: "data-science-with-python-ai",
    title: "Data Science with Python & AI",
    category: "data-science",
    level: "Intermediate",
    pages: 280,
    priceCents: 2299,
    regularPriceCents: 3299,
    saleLabel: "Sale 30%",
    description: "Build powerful data pipelines and predictive models using Python, pandas, and modern AI tools.",
  },
  {
    // Live slug really ends in "-2".
    slug: "deep-learning-architecture-2",
    title: "Deep Learning Architecture",
    category: "machine-learning",
    level: "Advanced",
    pages: 320,
    priceCents: 2799,
    regularPriceCents: 3999,
    saleLabel: "Sale 30%",
    description: "Dive deep into CNNs, RNNs, transformers, and the mathematics behind modern deep learning systems.",
  },
  {
    slug: "generative-ai-from-gpt-to-diffusion",
    title: "Generative AI: From GPT to Diffusion",
    category: "ai-fundamentals",
    level: "Intermediate",
    pages: 210,
    priceCents: 1899,
    regularPriceCents: 2699,
    saleLabel: "Sale 30%",
    description: "Understand the technology behind ChatGPT, DALL-E, Midjourney, and the generative AI revolution.",
  },
  {
    slug: "machine-learning-decoded",
    title: "Machine Learning Decoded",
    category: "machine-learning",
    level: "Intermediate",
    pages: 240,
    priceCents: 1999,
    regularPriceCents: 2899,
    saleLabel: "Sale 31%",
    description: "A hands-on guide to understanding and implementing machine learning algorithms in real-world scenarios.",
  },
  {
    slug: "natural-language-processing",
    title: "Natural Language Processing",
    category: "data-science",
    level: "Advanced",
    pages: 245,
    priceCents: 2399,
    regularPriceCents: 3399,
    saleLabel: "Sale 29%",
    description: "Build text analysis pipelines, chatbots, and language understanding systems from scratch.",
  },
  {
    slug: "prompt-engineering-mastery",
    title: "Prompt Engineering Mastery",
    category: "prompt-engineering",
    level: "Beginner",
    pages: 150,
    priceCents: 1299,
    regularPriceCents: 1899,
    saleLabel: "Sale 32%",
    description: "The definitive guide to crafting prompts that unlock the full potential of large language models.",
  },
  {
    slug: "robotics-ai-integration",
    title: "Robotics & AI Integration",
    category: "automation",
    level: "Advanced",
    pages: 270,
    priceCents: 2699,
    regularPriceCents: 3899,
    saleLabel: "Sale 32%",
    description: "Connect artificial intelligence with physical systems — from autonomous vehicles to smart manufacturing.",
  },
  {
    slug: "the-ethics-of-artificial-intelligence",
    title: "The Ethics of Artificial Intelligence",
    category: "ai-ethics",
    level: "Beginner",
    pages: 160,
    priceCents: 1199,
    regularPriceCents: 1699,
    saleLabel: "Sale 29%",
    description: "Navigate the complex moral landscape of AI development, bias, privacy, and responsible innovation.",
  },
];

/** The six courses featured in the Home "Intelligence Library" section (live home page). */
export const featuredCourseSlugs: readonly string[] = [
  "ai-automation-playbook",
  "ai-for-business-strategy",
  "ai-for-healthcare-innovation",
  "ai-fundamentals-the-complete-guide",
  "ai-product-management",
  "ai-powered-marketing",
];

/**
 * Copy shared by every product page (Afik approved the new wording, 2026-12-02).
 * Per-course text (summary, outcomes, modules) is in course-outlines.ts.
 */
export const productPageCopy = {
  backLink: "Back to Library",
  format: "Self-paced",
  details: ["50 narrated lessons", "About 3 hours"],
  aboutHeading: "About this course",
  outcomesHeading: "What you'll learn",
  includesHeading: "What's included",
  includes: [
    "Lifetime access to all content",
    "50 narrated video lessons, about 4 minutes each (around 3 hours in total)",
    "7–8 modules that build step by step, from the basics to applying what you learn",
    "A 4-question quiz at the end of every lesson, with instant feedback",
    "Key points and the full lesson text to read along or review later",
    "Progress tracking: the player remembers where you stopped",
    "Learn at your own pace, on desktop or phone",
    "Instant access after payment, with your invoice sent by email",
    "180-day money-back guarantee",
  ],
  guaranteeTitle: "180-Day Guarantee",
  guaranteeText: "Not satisfied? Get a full refund, no questions asked.",
  howHeading: "How the lessons work",
  howText:
    "Each lesson is a short narrated slide video. The slides follow the narration point by point, and you can pause, change speed or jump between slides. When the lesson ends, a quick quiz checks what you understood before you move on.",
  modulesHeading: "Modules",
  relatedHeading: "Related Learning Paths",
} as const;

export function getCourse(slug: string): Course | undefined {
  return courses.find((c) => c.slug === slug);
}

export function coursesInCategory(slug: CategorySlug): Course[] {
  return courses.filter((c) => c.category === slug);
}

/** Live site shows the other courses of the same category as "Related Learning Paths". */
export function relatedCourses(course: Course): Course[] {
  return courses.filter((c) => c.category === course.category && c.slug !== course.slug);
}
