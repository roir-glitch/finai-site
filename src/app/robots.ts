import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  if (process.env.SITE_PUBLIC !== "1") return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin/", "/account/", "/partners/", "/api/", "/checkout/", "/pay/"] },
    sitemap: `${appUrl()}/sitemap.xml`,
  };
}
