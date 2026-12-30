import "server-only";
import { audit } from "./audit";
import { bestTransactionId, findTransactionIdByInvoice, getTransactionDetails, recentTransactionsByInvoice, type TransactionDetails } from "./authnet";
import { authnetConfigured, serviceRoleConfigured } from "./env";
import { fulfillApprovedPayment, reverseOrder } from "./fulfillment";
import { createAdminClient } from "./supabase/admin";
import { reconcileWixOrder } from "./wix-sync";
import { reconcileDodoOrder } from "./dodo-sync";

// One place that turns an Authorize.Net transaction into an order change. Used by the
// webhook and by active reconciliation (return page, back office), so a payment is
// fulfilled even if the webhook never arrives. Every path is idempotent.

/** "First Last" from the billing details the customer typed on the Authorize.Net payment page. */
export function billToName(t: Pick<TransactionDetails, "billTo">): string | null {
  const n = [t.billTo?.firstName, t.billTo?.lastName].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");
  return n || null;
}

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
      name: billToName(t),
    });
  }
  if (t.responseCode === 2 || t.responseCode === 3) {
    const db = createAdminClient();
    const { data: changed } = await db.from("orders").update({ status: "declined", updated_at: new Date().toISOString() })
      .eq("ref", ref).in("status", ["pending", "declined"]).select("*").maybeSingle();
    if (changed) {
      // Separate write: before migration 0007 decline_reason does not exist, and the status above must still be saved.
      const reason = t.responseReasonDescription ? `${t.responseReasonDescription}${t.responseReasonCode ? ` (code ${t.responseReasonCode})` : ""}` : null;
      const last4 = (t.payment?.creditCard?.cardNumber ?? "").replace(/\D/g, "").slice(-4) || null;
      await db.from("orders").update({
        decline_reason: reason,
        ...(last4 ? { card_last4: last4 } : {}),
        ...(!changed.customer_phone && t.billTo?.phoneNumber ? { customer_phone: t.billTo.phoneNumber } : {}),
      }).eq("id", changed.id);
      // Separate write: before migration 0010 customer_name does not exist.
      if (!changed.customer_name && billToName(t)) await db.from("orders").update({ customer_name: billToName(t) }).eq("id", changed.id);
    }
    return "declined";
  }
  return "held"; // 4 = held for review: leave pending
}

export async function applyReversal(t: TransactionDetails): Promise<string> {
  const original = t.refTransId ? await getTransactionDetails(t.refTransId) : t;
  const ref = original.order?.invoiceNumber;
  if (!ref) return "no_ref";
  await reverseOrder(ref, "refunded", null, { moneyReturned: true });
  return "refunded";
}

const lastCheck = new Map<string, number>();

/**
 * Asks Authorize.Net directly whether a pending order was paid, and fulfills it if so.
 * `force` skips the throttle (back office button).
 */
export async function reconcileOrder(ref: string, { force = false } = {}): Promise<string> {
  if (!serviceRoleConfigured) return "not_configured";
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("id, status, created_at, provider").eq("ref", ref).maybeSingle();
  if (!order) return "unknown_order";
  // Wix and Dodo orders are checked with them; Shopify orders only arrive by webhook.
  if (order.provider === "wix") return reconcileWixOrder(ref, { force });
  if (order.provider === "dodo") return reconcileDodoOrder(ref, { force });
  if (order.provider === "shopify") return order.status;
  if (!authnetConfigured) return "not_configured";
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

/**
 * Checks every pending order of the last 3 days against Authorize.Net with one listing:
 * paid → approved and fulfilled; declined → declined with the bank's reason; nothing → stays pending
 * (the customer opened the payment page and left without paying).
 */
export async function reconcilePendingOrders(): Promise<{ checked: number; approved: number; declined: number; notPaid: number }> {
  const out = { checked: 0, approved: 0, declined: 0, notPaid: 0 };
  if (!authnetConfigured || !serviceRoleConfigured) return out;
  const db = createAdminClient();
  const since = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
  // Also declined orders that have no reason yet (declined before reasons were recorded); before
  // migration 0007 that column does not exist, so fall back to pending orders only.
  const withReason = await db.from("orders").select("ref").or("status.eq.pending,and(status.eq.declined,decline_reason.is.null)").eq("provider", "authnet").gte("created_at", since).limit(300);
  const { data: pending } = withReason.error
    ? await db.from("orders").select("ref").eq("status", "pending").eq("provider", "authnet").gte("created_at", since).limit(300)
    : withReason;
  if (!pending?.length) return out;
  const byRef = await recentTransactionsByInvoice(3);
  const found: string[] = [];
  for (const { ref } of pending) {
    out.checked++;
    const transId = bestTransactionId(byRef.get(ref));
    if (transId) found.push(transId);
    else out.notPaid++;
  }
  for (let i = 0; i < found.length; i += 5) {
    await Promise.all(found.slice(i, i + 5).map(async (transId) => {
      try {
        const result = await applyCaptured(await getTransactionDetails(transId));
        if (result === "fulfilled") out.approved++;
        else if (result === "declined") out.declined++;
      } catch {
        // one failing order must not stop the others; it stays pending and is checked next time
      }
    }));
  }
  await audit(null, "authnet.reconciled_pending", { type: "orders" }, null, out);
  return out;
}
