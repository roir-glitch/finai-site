import { describe, expect, it } from "vitest";
import { categories } from "./categories";
import { courseOutlines } from "./course-outlines";
import { courses, featuredCourseSlugs, getCourse, productPageCopy, relatedCourses } from "./courses";
import { homePlanFeatures, plans, pricingPageCopy, pricingPageFeatures } from "./plans";
import { LEVELS } from "./types";
import { blend, contrastRatio, hexToRgb } from "@/lib/contrast";
import { formatUsd } from "@/lib/format";

describe("course content", () => {
  it("has exactly 16 courses with unique slugs", () => {
    expect(courses).toHaveLength(16);
    expect(new Set(courses.map((c) => c.slug)).size).toBe(16);
  });

  it("uses 8 categories, all of them", () => {
    expect(categories).toHaveLength(8);
    const used = new Set(courses.map((c) => c.category));
    expect(used.size).toBe(8);
    for (const c of courses) expect(categories.some((k) => k.slug === c.category)).toBe(true);
  });

  it("uses only the 3 levels", () => {
    for (const c of courses) expect(LEVELS).toContain(c.level);
  });

  it("has sane prices and page counts", () => {
    for (const c of courses) {
      expect(c.priceCents).toBeGreaterThan(0);
      expect(c.regularPriceCents).toBeGreaterThan(c.priceCents);
      expect(c.pages).toBeGreaterThan(0);
      expect(c.description.length).toBeGreaterThan(20);
    }
  });

  it("features 6 existing courses on Home", () => {
    expect(featuredCourseSlugs).toHaveLength(6);
    for (const s of featuredCourseSlugs) expect(getCourse(s)).toBeDefined();
  });

  it("related courses match the live site (same category, excluding itself)", () => {
    const robotics = getCourse("robotics-ai-integration")!;
    expect(relatedCourses(robotics).map((c) => c.slug)).toEqual(["ai-automation-playbook"]);
    const ethics = getCourse("the-ethics-of-artificial-intelligence")!;
    expect(relatedCourses(ethics)).toHaveLength(0);
  });
});

describe("plans", () => {
  it("are the 4 bundles by course count (Afik, 2026-12-02)", () => {
    expect(plans.map((p) => [p.name, formatUsd(p.priceCents)])).toEqual([
      ["Starter", "$250"],
      ["Professional", "$400"],
      ["Enterprise", "$1,000"],
      ["Ultimate", "$1,500"],
    ]);
    expect(plans.filter((p) => p.featured).map((p) => p.slug)).toEqual(["professional"]);
  });

  it("have feature lists for both Home and /pricing", () => {
    for (const p of plans) {
      expect(homePlanFeatures[p.slug]?.length).toBeGreaterThan(0);
      expect(pricingPageFeatures[p.slug]?.length).toBeGreaterThan(0);
    }
  });
});

describe("formatUsd", () => {
  it("formats cents", () => {
    expect(formatUsd(1599)).toBe("$15.99");
    expect(formatUsd(100000)).toBe("$1,000");
  });
});

describe("category tint contrast", () => {
  it("label ink passes 4.5:1 on the label chip (70% white over tint)", () => {
    for (const c of categories) {
      const chip = blend([255, 255, 255], 0.7, hexToRgb(c.tint));
      expect(contrastRatio(hexToRgb(c.ink), chip), c.name).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(hexToRgb(c.ink), hexToRgb(c.tint)), c.name).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe("bundle copy", () => {
  it("makes no claim that is still waiting for Afik's decision", () => {
    const text = JSON.stringify([plans, pricingPageFeatures, pricingPageCopy, productPageCopy]);
    for (const banned of ["eBook", "180-day", "Lifetime", "Team license", "consultation", "Priority support", "Downloadable"]) {
      expect(text).not.toContain(banned);
    }
  });
  it("has an outline for every course", () => {
    for (const c of courses) expect(courseOutlines[c.slug]?.modules.length).toBeGreaterThan(5);
  });
});
