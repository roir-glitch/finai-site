import "server-only";
import { audit } from "./audit";
import { findTransactionIdByInvoice, getTransactionDetails, type TransactionDetails } from "./authnet";
import { authnetConfigured, serviceRoleConfigured } from "./env";
import { fulfillApprovedPayment, reverseOrder } from "./fulfillment";
import { createAdminClient } from "./supabase/admin";

// One place that turns an Authorize.Net transaction into an order change. Used by the
// webhook and by active reconciliation (return page, back office), so a payment is
// fulfilled even if the webhook never arrives. Every path is idempotent.

export async function applyCaptured(t: TransactionDetails): Promise<string> {
  const ref = t.order?.invoiceNumber ?? "";
  if (!ref) return "no_ref";
  if (t.responseCode === 1) {
    const amount = Math.round((t.settleAmount ?? t.authAmount ?? 0) * 100);
    const last4 = (t.payment?.creditCard?.cardNumber ?? "").replace(/\D/g, "").slice(-4) || null;
    return fulfillApprovedPayment({
      ref,
      transId: t.transId,
      amountCents: amount,
      cardLast4: last4,
      cardBrand: t.payment?.creditCard?.cardType ?? null,
      phone: t.billTo?.phoneNumber ?? null,
    });
  }
  if (t.responseCode === 2 || t.responseCode === 3) {
    await createAdminClient().from("orders").update({ status: "declined" }).eq("ref", ref).eq("status", "pending");
    return "declined";
  }
  return "held"; // 4 = held for review: leave pending
}

export async function applyReversal(t: TransactionDetails): Promise<string> {
  const original = t.refTransId ? await getTransactionDetails(t.refTransId) : t;
  const ref = original.order?.invoiceNumber;
  if (!ref) return "no_ref";
  await reverseOrder(ref, "refunded", null);
  return "refunded";
}

const lastCheck = new Map<string, number>();

/**
 * Asks Authorize.Net directly whether a pending order was paid, and fulfills it if so.
 * `force` skips the throttle (back office button).
 */
export async function reconcileOrder(ref: string, { force = false } = {}): Promise<string> {
  if (!authnetConfigured || !serviceRoleConfigured) return "not_configured";
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("id, status, created_at").eq("ref", ref).maybeSingle();
  if (!order) return "unknown_order";
  if (order.status !== "pending") return order.status;
  if (!force) {
    if (Date.now() - new Date(order.created_at).getTime() > 2 * 24 * 3600 * 1000) return "pending";
    const prev = lastCheck.get(ref) ?? 0;
    if (Date.now() - prev < 8000) return "pending";
  }
  lastCheck.set(ref, Date.now());
  try {
    const transId = await findTransactionIdByInvoice(ref);
    if (!transId) return "not_found";
    const t = await getTransactionDetails(transId);
    const result = await applyCaptured(t);
    await audit(null, "authnet.reconciled", { type: "order", id: order.id }, null, { ref, transId, result });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "authnet.reconcile.error", { type: "order", id: order.id }, null, { ref, message: message.slice(0, 300) });
    return "error";
  }
}
