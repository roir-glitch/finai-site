import { NextResponse, type NextRequest } from "next/server";
import { serviceRoleConfigured } from "@/lib/env";
import { reconcileOrder } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

// Returns ONLY the status of an order reference (no personal data). While an order is
// pending it also asks Authorize.Net directly, so a missed webhook does not block the customer.
export async function GET(req: NextRequest) {
  const ref = req.nextUrl.searchParams.get("ref") ?? "";
  if (!serviceRoleConfigured || !/^[A-F0-9]{16}$/.test(ref)) return NextResponse.json({ status: "unknown" });
  const db = createAdminClient();
  const read = async () => (await db.from("orders").select("status").eq("ref", ref).maybeSingle()).data?.status ?? "unknown";
  let status = await read();
  if (status === "pending") {
    await reconcileOrder(ref);
    status = await read();
  }
  return NextResponse.json({ status }, { headers: { "Cache-Control": "no-store" } });
}
