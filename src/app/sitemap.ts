import type { MetadataRoute } from "next";
import { categories } from "@/content/categories";
import { courses } from "@/content/courses";
import { appUrl } from "@/lib/env";
import { listMinis } from "@/lib/minis";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const minis = await listMinis();
  const pages = ["", "/courses/", "/mini-courses/", "/pricing/", "/about/", "/contact/", "/terms-conditions/", "/privacy-policy/", "/refund-policy/"];
  return [
    ...pages.map((p) => ({ url: `${base}${p || "/"}` })),
    ...courses.map((c) => ({ url: `${base}/product/${c.slug}/` })),
    ...categories.map((c) => ({ url: `${base}/product-category/${c.slug}/` })),
    ...minis.map((m) => ({ url: `${base}/mini-courses/${m.slug}/` })),
  ];
}
