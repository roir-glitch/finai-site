import "server-only";
import { audit } from "./audit";
import { serviceRoleConfigured, wixConfigured } from "./env";
import { fulfillApprovedPayment, reverseOrder } from "./fulfillment";
import { createAdminClient } from "./supabase/admin";
import { hasWixChargeback, isWixPaid, isWixRefunded, wixCents, wixOrderName, wixOrdersByCart, wixOrdersById, type WixOrder } from "./wix";

// Wix reports nothing to us by itself (that would need a Wix app), so the site asks Wix:
// on the customer's return page, from the Orders page and from the "Check unpaid orders now"
// button. Every step is idempotent, like the Authorize.Net and Shopify paths.

/** A paid Wix order → our order approved and fulfilled. */
async function applyPaid(ref: string, o: WixOrder): Promise<string> {
  return fulfillApprovedPayment({
    ref,
    transId: o.id,
    amountCents: wixCents(o.priceSummary?.total),
    cardLast4: null,
    cardBrand: null,
    phone: o.billingInfo?.contactDetails?.phone ?? null,
    name: wixOrderName(o),
    wix: { orderId: o.id, currency: (o.currency ?? "USD").toUpperCase(), amountCents: wixCents(o.priceSummary?.total) },
  });
}

const lastCheck = new Map<string, number>();

/** One pending Wix order: was it paid? (return page and the per-order check button) */
export async function reconcileWixOrder(ref: string, { force = false } = {}): Promise<string> {
  if (!wixConfigured || !serviceRoleConfigured) return "not_configured";
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("id, status, created_at, provider_checkout_id").eq("ref", ref).maybeSingle();
  if (!order) return "unknown_order";
  if (order.status !== "pending" && order.status !== "declined") return order.status;
  if (!order.provider_checkout_id) return "no_checkout";
  if (!force) {
    if (Date.now() - new Date(order.created_at).getTime() > 2 * 24 * 3600 * 1000) return "pending";
    if (Date.now() - (lastCheck.get(ref) ?? 0) < 8000) return "pending";
  }
  lastCheck.set(ref, Date.now());
  try {
    const o = (await wixOrdersByCart([order.provider_checkout_id])).get(order.provider_checkout_id);
    if (!o) return "not_found";
    if (!isWixPaid(o)) return `wix_${(o.paymentStatus ?? "unknown").toLowerCase()}`;
    const result = await applyPaid(ref, o);
    await audit(null, "wix.reconciled", { type: "order", id: order.id }, null, { ref, wixOrder: o.id, result });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "wix.reconcile.error", { type: "order", id: order.id }, null, { ref, message: message.slice(0, 300) });
    return "error";
  }
}

let lastSync = 0;

/**
 * All Wix orders at once: pending orders of the last 3 days that were paid get fulfilled;
 * paid orders of the last 180 days that Wix refunded or charged back get reversed.
 * `force` skips the 2-minute throttle (button).
 */
export async function syncWixOrders({ force = false } = {}): Promise<{ approved: number; refunded: number; chargebacks: number; error?: string }> {
  const out = { approved: 0, refunded: 0, chargebacks: 0 };
  if (!wixConfigured || !serviceRoleConfigured) return out;
  if (!force && Date.now() - lastSync < 2 * 60 * 1000) return out;
  lastSync = Date.now();
  const db = createAdminClient();
  try {
    const since3 = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
    const { data: pending } = await db.from("orders").select("ref, provider_checkout_id")
      .eq("provider", "wix").in("status", ["pending", "declined"]).not("provider_checkout_id", "is", null)
      .gte("created_at", since3).limit(300);
    if (pending?.length) {
      const byCart = await wixOrdersByCart(pending.map((p) => p.provider_checkout_id as string));
      for (const p of pending) {
        const o = byCart.get(p.provider_checkout_id as string);
        if (o && isWixPaid(o) && (await applyPaid(p.ref, o)) === "fulfilled") out.approved++;
      }
    }

    const since180 = new Date(Date.now() - 180 * 24 * 3600 * 1000).toISOString();
    const { data: paid } = await db.from("orders").select("ref, status, provider_order_id")
      .eq("provider", "wix").in("status", ["approved", "refunded"]).not("provider_order_id", "is", null)
      .gte("created_at", since180).limit(500);
    if (paid?.length) {
      const byId = await wixOrdersById(paid.map((p) => p.provider_order_id as string));
      for (const p of paid) {
        const o = byId.get(p.provider_order_id as string);
        if (!o) continue;
        if (hasWixChargeback(o)) {
          await reverseOrder(p.ref, "chargeback", null);
          out.chargebacks++;
        } else if (isWixRefunded(o)) {
          // Wix itself reports the refund, so the money went back: the customer is told (once).
          await reverseOrder(p.ref, "refunded", null, { moneyReturned: true });
          if (p.status === "approved") out.refunded++;
        }
      }
    }
    if (out.approved || out.refunded || out.chargebacks) await audit(null, "wix.synced", { type: "orders" }, null, out);
    return out;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "wix.sync.error", { type: "orders" }, null, { message: message.slice(0, 300) });
    return { ...out, error: message.slice(0, 300) };
  }
}
