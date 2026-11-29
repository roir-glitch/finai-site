import { NextResponse, type NextRequest } from "next/server";
import { serviceRoleConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

// Returns ONLY the status of an order reference (no personal data).
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  if (!serviceRoleConfigured || !/^[A-F0-9]{16}$/.test(ref)) return NextResponse.json({ status: "unknown" });
  const { data } = await createAdminClient().from("orders").select("status").eq("ref", ref).maybeSingle();
  return NextResponse.json({ status: data?.status ?? "unknown" }, { headers: { "Cache-Control": "no-store" } });
}
