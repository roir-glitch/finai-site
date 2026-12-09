import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// One-time email links built from a token hash (staff invites): verifies it and signs the user in.
const NEXT_ALLOWED = ["/admin/set-password/", "/account/"];

export async function GET(req: NextRequest) {
  const tokenHash = req.nextUrl.searchParams.get("token_hash");
  const type = req.nextUrl.searchParams.get("type") as EmailOtpType | null;
  const nextRaw = req.nextUrl.searchParams.get("next") ?? "/account/";
  const next = NEXT_ALLOWED.includes(nextRaw) ? nextRaw : "/account/";
  if (supabaseConfigured && tokenHash && type && ["recovery", "invite", "magiclink"].includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return NextResponse.redirect(new URL(next, req.url));
  }
  const fail = next.startsWith("/admin/") ? "/admin/login/?error=link" : "/account/login/?error=link";
  return NextResponse.redirect(new URL(fail, req.url));
}
