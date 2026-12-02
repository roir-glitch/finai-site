import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Live WordPress site uses trailing slashes (/product/<slug>/); keep identical URLs.
  trailingSlash: true,
  poweredByHeader: false,
  // Course content packages are uploaded in the back office (~5 MB for all 16 courses).
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  // Self-hosted on Afik's AWS server (Docker): a small standalone server bundle.
  output: "standalone",
  async headers() {
    // Until go-live (SITE_PUBLIC=1 at build time) keep every response out of search engines.
    if (process.env.SITE_PUBLIC === "1") return [];
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  async redirects() {
    // Old WooCommerce / WordPress paths. 301 as required by docs/SPEC.md §10.
    return [
      { source: "/cart", destination: "/checkout/", statusCode: 301 },
      { source: "/my-account", destination: "/account/", statusCode: 301 },
      { source: "/my-account/:path*", destination: "/account/", statusCode: 301 },
      // Old WooCommerce checkout sub-pages. /checkout and /checkout/return are our own pages.
      { source: "/checkout/order-received/:path*", destination: "/account/", statusCode: 301 },
      { source: "/checkout/order-pay/:path*", destination: "/account/", statusCode: 301 },
      { source: "/terms-and-conditions", destination: "/terms-conditions/", statusCode: 301 },
      // The live home page links "View All" to /products/, which 404s there.
      { source: "/products", destination: "/courses/", statusCode: 301 },
    ];
  },
};

export default nextConfig;
