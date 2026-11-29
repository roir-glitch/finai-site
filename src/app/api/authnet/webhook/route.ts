import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { getTransactionDetails, verifyWebhookSignature } from "@/lib/authnet";
import { authnetConfigured, serviceRoleConfigured } from "@/lib/env";
import { fulfillApprovedPayment, reverseOrder } from "@/lib/fulfillment";
import { createAdminClient } from "@/lib/supabase/admin";

// Authorize.Net webhook. Exempt from the site password (middleware) because it is
// authenticated by its own HMAC signature. The payload is only a hint: every
// transaction is re-read from Authorize.Net before anything changes.

export async function POST(req: NextRequest) {
  if (!authnetConfigured || !serviceRoleConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-anet-signature"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let event: { eventType?: string; payload?: { id?: string } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const transId = event.payload?.id;
  if (!transId) return NextResponse.json({ ok: true });

  const t = await getTransactionDetails(String(transId));
  const type = event.eventType ?? "";

  if (type === "net.authorize.payment.authcapture.created" || type === "net.authorize.payment.capture.created") {
    const ref = t.order?.invoiceNumber ?? "";
    if (t.responseCode === 1 && ref) {
      const amount = Math.round((t.settleAmount ?? t.authAmount ?? 0) * 100);
      const last4 = (t.payment?.creditCard?.cardNumber ?? "").replace(/\D/g, "").slice(-4) || null;
      const result = await fulfillApprovedPayment({
        ref,
        transId: t.transId,
        amountCents: amount,
        cardLast4: last4,
        cardBrand: t.payment?.creditCard?.cardType ?? null,
        phone: t.billTo?.phoneNumber ?? null,
      });
      return NextResponse.json({ ok: true, result });
    }
    if (ref) {
      await createAdminClient().from("orders").update({ status: "declined" }).eq("ref", ref).eq("status", "pending");
    }
    return NextResponse.json({ ok: true });
  }

  if (type === "net.authorize.payment.refund.created" || type === "net.authorize.payment.void.created") {
    const original = t.refTransId ? await getTransactionDetails(t.refTransId) : t;
    const ref = original.order?.invoiceNumber;
    if (ref) await reverseOrder(ref, "refunded", null);
    return NextResponse.json({ ok: true });
  }

  await audit(null, "authnet.webhook.ignored", { type: "event", id: String(transId) }, null, { eventType: type });
  return NextResponse.json({ ok: true });
}
