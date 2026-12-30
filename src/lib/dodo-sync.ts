import "server-only";
import { audit } from "./audit";
import { dodoConfigured, serviceRoleConfigured } from "./env";
import { dodoPayment, dodoSession, type DodoPayment } from "./dodo";
import { fulfillApprovedPayment } from "./fulfillment";
import { createAdminClient } from "./supabase/admin";

/** A succeeded Dodo payment → our order approved and fulfilled (idempotent). */
export async function applyDodoPayment(ref: string, p: DodoPayment): Promise<string> {
  const total = p.total_amount ?? 0;
  return fulfillApprovedPayment({
    ref,
    transId: p.payment_id,
    amountCents: total,
    cardLast4: p.card_last_four ?? null,
    cardBrand: p.card_network ?? null,
    phone: p.customer?.phone_number ?? null,
    name: p.customer?.name?.trim() || null,
    dodo: { paymentId: p.payment_id, currency: (p.currency ?? "USD").toUpperCase(), totalCents: total, sessionId: p.checkout_session_id ?? null },
  });
}

const lastCheck = new Map<string, number>();

/** One pending Dodo order: was it paid? (return page, check buttons). The webhook normally gets there first. */
export async function reconcileDodoOrder(ref: string, { force = false } = {}): Promise<string> {
  if (!dodoConfigured || !serviceRoleConfigured) return "not_configured";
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
    const s = await dodoSession(order.provider_checkout_id);
    if (!s.payment_id) return "pending";
    const p = await dodoPayment(s.payment_id);
    if (p.status !== "succeeded") return `dodo_${p.status ?? "unknown"}`;
    const result = await applyDodoPayment(ref, p);
    await audit(null, "dodo.reconciled", { type: "order", id: order.id }, null, { ref, payment: p.payment_id, result });
    return result;
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "dodo.reconcile.error", { type: "order", id: order.id }, null, { ref, message: message.slice(0, 300) });
    return "error";
  }
}

/** All pending Dodo orders of the last 3 days (the "Check unpaid orders now" button). */
export async function syncDodoPending(): Promise<{ approved: number; error?: string }> {
  if (!dodoConfigured || !serviceRoleConfigured) return { approved: 0 };
  const since = new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString();
  const { data } = await createAdminClient().from("orders").select("ref")
    .eq("provider", "dodo").in("status", ["pending", "declined"]).not("provider_checkout_id", "is", null)
    .gte("created_at", since).order("created_at", { ascending: false }).limit(50);
  let approved = 0;
  for (const o of data ?? []) if ((await reconcileDodoOrder(o.ref, { force: true })) === "fulfilled") approved++;
  return { approved };
}
