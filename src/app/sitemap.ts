import type { MetadataRoute } from "next";
import { categories } from "@/content/categories";
import { courses } from "@/content/courses";
import { appUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = appUrl();
  const pages = ["", "/courses/", "/pricing/", "/about/", "/contact/", "/terms-conditions/", "/privacy-policy/", "/refund-policy/"];
  return [
    ...pages.map((p) => ({ url: `${base}${p || "/"}` })),
    ...courses.map((c) => ({ url: `${base}/product/${c.slug}/` })),
    ...categories.map((c) => ({ url: `${base}/product-category/${c.slug}/` })),
  ];
}
