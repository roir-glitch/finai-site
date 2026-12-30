import { NextResponse, type NextRequest } from "next/server";
import { isAuthorized } from "@/lib/basic-auth";
import { updateSession } from "@/lib/supabase/middleware";

// Password gate for the whole preview site (pages, API and assets), until SITE_PUBLIC=1.
// Only /_next/static and /favicon.ico skip it (see `config.matcher`).
// In production a missing SITE_PASSWORD blocks everything (fail closed).
// Locally (`pnpm dev`) the gate is skipped only when SITE_PASSWORD is unset.
// Server-to-server endpoints that carry their own signature (payment webhook,
// product signal) skip the password; they reject unsigned requests themselves.

const SIGNED_ENDPOINTS = ["/api/authnet/webhook", "/api/shopify/webhook", "/api/dodo/webhook", "/api/product-signal"];

const ROBOTS = "noindex, nofollow";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname.replace(/\/+$/, "");
  if (SIGNED_ENDPOINTS.includes(path)) return NextResponse.next();

  // Go-live switch: SITE_PUBLIC=1 opens the site to everyone and lets search engines in.
  if (process.env.SITE_PUBLIC === "1") return updateSession(request, NextResponse.next({ request }));

  const password = process.env.SITE_PASSWORD;
  const isProduction = process.env.NODE_ENV === "production";

  if (!password && !isProduction) {
    const res = NextResponse.next({ request });
    res.headers.set("X-Robots-Tag", ROBOTS);
    return updateSession(request, res);
  }

  if (!password) {
    return new NextResponse("Site is not configured.", {
      status: 503,
      headers: { "X-Robots-Tag": ROBOTS, "Cache-Control": "no-store", "Content-Type": "text/plain" },
    });
  }

  if (await isAuthorized(request.headers.get("authorization"), password)) {
    const res = NextResponse.next({ request });
    res.headers.set("X-Robots-Tag", ROBOTS);
    return updateSession(request, res);
  }

  return new NextResponse("Authentication required.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="FINAI preview", charset="UTF-8"',
      "X-Robots-Tag": ROBOTS,
      "Cache-Control": "no-store",
      "Content-Type": "text/plain",
    },
  });
}

export const config = {
  matcher: ["/((?!_next/static/|favicon\\.ico$).*)"],
};
