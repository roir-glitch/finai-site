import { expect, test } from "@playwright/test";
import { categories } from "../src/content/categories";
import { courses } from "../src/content/courses";

const staticPages: [string, string | RegExp][] = [
  ["/", "Master in AI."],
  ["/courses/", "Intelligence Library."],
  ["/pricing/", "Invest in Intelligence."],
  ["/about/", "Weaving Intelligence."],
  ["/contact/", "Let's Connect."],
  ["/terms-conditions/", "Terms & Conditions"],
  ["/privacy-policy/", "Privacy Policy"],
  ["/refund-policy/", "Refund Policy"],
  ["/checkout/", "Checkout."],
  ["/account/", "My courses."],
];

const pages: [string, string | RegExp][] = [
  ...staticPages,
  ...courses.map((c): [string, string] => [`/product/${c.slug}/`, c.title]),
  ...categories.map((c): [string, string] => [`/product-category/${c.slug}/`, `${c.name}.`]),
];

test.describe("every page returns 200, renders its H1 and is noindex", () => {
  for (const [path, h1] of pages) {
    test(path, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      expect(res?.headers()["x-robots-tag"]).toContain("noindex");
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toHaveText(h1);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
      // Responsive down to 375px: no sideways scrolling.
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});

test.describe("301 redirects for old WordPress / WooCommerce paths", () => {
  const redirects: [string, string][] = [
    ["/cart/", "/checkout/"],
    ["/my-account/", "/account/"],
    ["/my-account/orders/", "/account/"],
    ["/checkout/order-received/123/", "/account/"],
    ["/terms-and-conditions/", "/terms-conditions/"],
    ["/products/", "/courses/"],
  ];
  for (const [from, to] of redirects) {
    test(`${from} -> ${to}`, async ({ request }) => {
      const res = await request.get(from, { maxRedirects: 0 });
      expect(res.status()).toBe(301);
      expect(new URL(res.headers()["location"], "http://x").pathname).toBe(to);
    });
  }
});

test("course filters narrow the list", async ({ page }) => {
  await page.goto("/courses/");
  await expect(page.getByRole("status")).toHaveText("Showing 16 of 16 courses");
  await page.getByRole("group", { name: "Category" }).getByRole("button", { name: "Machine Learning" }).click();
  await expect(page.getByRole("status")).toHaveText("Showing 3 of 16 courses");
  await page.getByRole("group", { name: "Level" }).getByRole("button", { name: "Advanced" }).click();
  await expect(page.getByRole("status")).toHaveText("Showing 2 of 16 courses");
});

test("buy button goes to the checkout placeholder", async ({ page }) => {
  await page.goto("/product/prompt-engineering-mastery/");
  await page.getByRole("link", { name: "Get Instant Access" }).click();
  await expect(page).toHaveURL(/\/checkout\/\?course=prompt-engineering-mastery/);
  await expect(page.getByText("Payments are not connected yet.")).toBeVisible();
  await expect(page.getByText("Prompt Engineering Mastery")).toBeVisible();
});
