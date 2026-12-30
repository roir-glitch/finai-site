import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { dodoWebhookSecret, verifyDodoSignature, type DodoPayment } from "@/lib/dodo";
import { applyDodoPayment } from "@/lib/dodo-sync";
import { dodoConfigured, serviceRoleConfigured } from "@/lib/env";
import { reverseOrder } from "@/lib/fulfillment";
import { createAdminClient } from "@/lib/supabase/admin";

// Dodo Payments webhook (payment.succeeded / payment.failed / refund.succeeded / dispute.*).
// Exempt from the site password (middleware) because it carries its own Standard Webhooks signature.
// Every step is idempotent: Dodo may deliver an event more than once.

interface DodoEvent {
  type?: string;
  data?: Record<string, unknown>;
}

async function orderByPayment(paymentId: string) {
  const { data } = await createAdminClient()
    .from("orders").select("ref, status").eq("provider", "dodo").eq("provider_order_id", paymentId).maybeSingle();
  return data;
}

export async function POST(req: NextRequest) {
  if (!dodoConfigured || !serviceRoleConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  const raw = await req.text();
  const secret = await dodoWebhookSecret();
  const ok = secret
    ? verifyDodoSignature(raw, {
        id: req.headers.get("webhook-id"),
        timestamp: req.headers.get("webhook-timestamp"),
        signature: req.headers.get("webhook-signature"),
      }, secret)
    : false;
  if (!ok) {
    await audit(null, "dodo.webhook.bad_signature", { type: "webhook" }, null, { bytes: raw.length, has_secret: Boolean(secret) });
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let ev: DodoEvent;
  try {
    ev = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const type = ev.type ?? "";
  const data = ev.data ?? {};

  try {
    let result = "ignored";
    let ref: string | null = null;
    if (type === "payment.succeeded" || type === "payment.failed") {
      const p = data as unknown as DodoPayment;
      ref = typeof p.metadata?.ref === "string" ? p.metadata.ref : null;
      if (!ref) result = "no_ref";
      else if (type === "payment.succeeded") result = await applyDodoPayment(ref, p);
      else {
        // A failed attempt: shown as declined with Dodo's reason; a later successful attempt still fulfils.
        const { data: upd } = await createAdminClient().from("orders")
          .update({ status: "declined", decline_reason: `Dodo: ${p.error_message ?? "payment failed"}`.slice(0, 300) })
          .eq("ref", ref).eq("provider", "dodo").eq("status", "pending").select("ref");
        result = upd?.length ? "declined" : "not_pending";
      }
    } else if (type === "refund.succeeded") {
      const paymentId = String(data.payment_id ?? "");
      const order = paymentId ? await orderByPayment(paymentId) : null;
      ref = order?.ref ?? null;
      if (!order) result = "unknown_order";
      else if (order.status !== "approved" && order.status !== "refunded") result = order.status === "chargeback" ? "already_chargeback" : "not_approved";
      else {
        // Dodo reports the refund as done, so the money went back: the customer is told (once).
        await reverseOrder(order.ref, "refunded", null, { moneyReturned: true });
        result = "refunded";
      }
    } else if (type.startsWith("dispute.")) {
      // Any dispute marks the order chargeback for good, whatever the outcome (Afik, 2026-12-18).
      const paymentId = String(data.payment_id ?? "");
      const order = paymentId ? await orderByPayment(paymentId) : null;
      ref = order?.ref ?? null;
      if (!order) result = "unknown_order";
      else if (order.status === "chargeback") result = "already_chargeback";
      else {
        await reverseOrder(order.ref, "chargeback", null);
        result = "chargeback";
      }
    }
    await audit(null, "dodo.webhook", { type: "order", id: ref ?? undefined }, null, { event: type, result });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "dodo.webhook.error", { type: "webhook" }, null, { event: type, message: message.slice(0, 300) });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
