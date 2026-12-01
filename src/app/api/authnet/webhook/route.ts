import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { getTransactionDetails, verifyWebhookSignature } from "@/lib/authnet";
import { authnetConfigured, serviceRoleConfigured } from "@/lib/env";
import { applyCaptured, applyReversal } from "@/lib/payments";

// Authorize.Net webhook. Exempt from the site password (middleware) because it is
// authenticated by its own HMAC signature. The payload is only a hint: every
// transaction is re-read from Authorize.Net before anything changes.

export async function POST(req: NextRequest) {
  if (!authnetConfigured || !serviceRoleConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-anet-signature"))) {
    await audit(null, "authnet.webhook.bad_signature", { type: "webhook" }, null, {
      hasHeader: Boolean(req.headers.get("x-anet-signature")),
      bytes: raw.length,
    });
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let event: { eventType?: string; payload?: { id?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const transId = event.payload?.id;
  const type = event.eventType ?? "";
  if (!transId) return NextResponse.json({ ok: true });

  try {
    const t = await getTransactionDetails(String(transId));
    let result = "ignored";
    if (type === "net.authorize.payment.authcapture.created" || type === "net.authorize.payment.capture.created") {
      result = await applyCaptured(t);
    } else if (type === "net.authorize.payment.refund.created" || type === "net.authorize.payment.void.created") {
      result = await applyReversal(t);
    }
    await audit(null, "authnet.webhook", { type: "transaction", id: String(transId) }, null, { eventType: type, result });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "authnet.webhook.error", { type: "transaction", id: String(transId) }, null, { eventType: type, message: message.slice(0, 300) });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
