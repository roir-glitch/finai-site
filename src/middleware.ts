import { NextResponse, type NextRequest } from "next/server";
import { isAuthorized } from "@/lib/basic-auth";

// Password gate for the whole preview site (pages, API and assets).
// Only /_next/static and /favicon.ico skip it (see `config.matcher`).
// In production a missing SITE_PASSWORD blocks everything (fail closed).
// Locally (`pnpm dev`) the gate is skipped only when SITE_PASSWORD is unset.

const ROBOTS = "noindex, nofollow";

export async function middleware(request: NextRequest) {
  const password = process.env.SITE_PASSWORD;
  const isProduction = process.env.NODE_ENV === "production";

  if (!password && !isProduction) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", ROBOTS);
    return res;
  }

  if (!password) {
    return new NextResponse("Site is not configured.", {
      status: 503,
      headers: { "X-Robots-Tag": ROBOTS, "Cache-Control": "no-store", "Content-Type": "text/plain" },
    });
  }

  if (await isAuthorized(request.headers.get("authorization"), password)) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", ROBOTS);
    return res;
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
