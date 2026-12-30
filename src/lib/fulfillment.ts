import "server-only";
import { audit } from "./audit";
import { sendEmail } from "./email";
import { appUrl } from "./env";
import { formatMoney, formatUsd } from "./format";
import { createAdminClient } from "./supabase/admin";

// One idempotent job after an approved payment (docs/SPEC.md §4).
// The UPDATE ... WHERE status='pending' is the lock: only one caller can win it, so the
// same transaction never creates two orders, invoices or entitlements.

export interface ApprovedPayment {
  ref: string;
  transId: string;
  amountCents: number;
  cardLast4: string | null;
  cardBrand: string | null;
  phone: string | null;
  /** Billing name the customer typed on the payment page, when the processor returns it. */
  name?: string | null;
  /** Shopify payments (other currencies): what the customer paid, and Shopify's USD (shop currency) amount. */
  shopify?: { currency: string; currencyAmountCents: number; usdAmountCents: number };
  /** Wix payments: the Wix order, and what Wix reports (the Wix site's currency, USD). */
  wix?: { orderId: string; currency: string; amountCents: number };
  /** Dodo payments: what Dodo reports (the customer's currency; USD unless Dodo converted). */
  dodo?: { paymentId: string; currency: string; totalCents: number; sessionId: string | null };
}

/** What the customer actually paid, for emails: "$250" or "€230". */
export function paidLabel(order: { provider?: string | null; currency?: string | null; currency_amount_cents?: number | null; amount_cents: number }): string {
  return order.provider !== "authnet" && order.currency_amount_cents
    ? formatMoney(order.currency_amount_cents, order.currency ?? "USD")
    : formatUsd(order.amount_cents);
}

export type FulfillResult = "fulfilled" | "already_done" | "unknown_order" | "amount_mismatch";

export async function findOrCreateUser(email: string): Promise<string> {
  const db = createAdminClient();
  const { data: existing } = await db.from("profiles").select("id").ilike("email", email).maybeSingle();
  if (existing) return existing.id;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw new Error(`createUser: ${error?.message}`);
  return data.user.id;
}

export async function grantCourses(customerId: string, courseIds: string[], orderId: string | null, grantedBy: string | null, note?: string) {
  if (!courseIds.length) return;
  const db = createAdminClient();
  const rows = courseIds.map((course_id) => ({
    customer_id: customerId,
    course_id,
    order_id: orderId,
    granted_by: grantedBy,
    note: note ?? null,
    granted_at: new Date().toISOString(),
    revoked_at: null,
  }));
  const { error } = await db.from("entitlements").upsert(rows, { onConflict: "customer_id,course_id" });
  if (error) throw new Error(`entitlements: ${error.message}`);
}

export async function fulfillApprovedPayment(p: ApprovedPayment): Promise<FulfillResult> {
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("*").eq("ref", p.ref).maybeSingle();
  if (!order) return "unknown_order";
  // "declined" too: the customer may retry on the payment page after a decline and then pay.
  if (order.status !== "pending" && order.status !== "declined") return "already_done";
  const isShopify = order.provider === "shopify";
  const isWix = order.provider === "wix";
  const isDodo = order.provider === "dodo";
  // Wix: the cart was created by our server with the exact USD price and the customer cannot change it.
  // Wix reports the total in the site currency (USD); in any other currency only the payment is checked.
  const amountOk = isShopify
    ? Boolean(p.shopify) && p.shopify!.currency === order.currency && p.shopify!.currencyAmountCents === order.currency_amount_cents
    : isWix
      ? Boolean(p.wix) && (p.wix!.currency !== "USD" || p.wix!.amountCents === order.amount_cents)
      : isDodo
        // Dodo: the session's price was set by our server. In USD the total must cover it (tax is added on top,
        // so it is usually higher); in a converted currency only the payment itself is checked.
        ? Boolean(p.dodo) && (!order.provider_checkout_id || !p.dodo!.sessionId || order.provider_checkout_id === p.dodo!.sessionId)
          && (p.dodo!.currency !== "USD" || p.dodo!.totalCents >= order.amount_cents)
        : order.amount_cents === p.amountCents;
  if (!amountOk) {
    await audit(null, "payment.amount_mismatch", { type: "order", id: order.id }, { expected: order.amount_cents }, { got: p.amountCents, transId: p.transId });
    await sendEmail(process.env.ADMIN_ALERT_EMAIL || "support@finaisolutions.co", "admin_alert", `Amount mismatch on order ${p.ref}`,
      isShopify
        ? `Expected ${formatMoney(order.currency_amount_cents ?? 0, order.currency)}, Shopify reported ${formatMoney(p.shopify?.currencyAmountCents ?? 0, p.shopify?.currency ?? order.currency)} (Shopify order ${p.transId}). Not fulfilled.`
        : isDodo
          ? `Expected ${formatUsd(order.amount_cents)}, Dodo reported ${formatMoney(p.dodo?.totalCents ?? 0, p.dodo?.currency ?? "USD")} (Dodo payment ${p.transId}). Not fulfilled.`
          : isWix
          ? `Expected ${formatUsd(order.amount_cents)}, Wix reported ${formatMoney(p.wix?.amountCents ?? 0, p.wix?.currency ?? "USD")} (Wix order ${p.transId}). Not fulfilled.`
          : `Expected ${formatUsd(order.amount_cents)}, Authorize.Net reported ${formatUsd(p.amountCents)} (transaction ${p.transId}). Not fulfilled.`);
    return "amount_mismatch";
  }

  const customerId = order.customer_id ?? (await findOrCreateUser(order.customer_email));
  const { data: won } = await db
    .from("orders")
    .update({
      status: "approved",
      customer_id: customerId,
      ...(isShopify
        ? { provider_order_id: p.transId, amount_cents: p.shopify!.usdAmountCents }
        : isWix
          ? { provider_order_id: p.transId, ...(p.wix!.currency !== "USD" ? { currency: p.wix!.currency, currency_amount_cents: p.wix!.amountCents } : {}) }
          : isDodo
          ? { provider_order_id: p.transId, ...(p.dodo!.currency !== "USD" ? { currency: p.dodo!.currency, currency_amount_cents: p.dodo!.totalCents } : {}) }
          : { authnet_transaction_id: p.transId }),
      card_last4: p.cardLast4,
      card_brand: p.cardBrand,
      customer_phone: order.customer_phone ?? p.phone,
      updated_at: new Date().toISOString(),
    })
    .eq("id", order.id)
    .in("status", ["pending", "declined"])
    .select("id")
    .maybeSingle();
  if (!won) return "already_done";
  // Separate write: before migration 0010 customer_name does not exist, and the payment above must still be saved.
  if (!order.customer_name && p.name) await db.from("orders").update({ customer_name: p.name }).eq("id", order.id);

  await grantCourses(customerId, order.course_ids, order.id, null);
  if (order.marketing_consent) {
    await db.from("profiles").update({ marketing_consent: true, consent_at: new Date().toISOString(), consent_source: "checkout" }).eq("id", customerId);
  }
  const { data: invoice } = await db.from("invoices").insert({ order_id: order.id }).select("number").single();

  const { data: courses } = await db.from("courses").select("title, kind, parent_course_id").in("id", order.course_ids);
  const list = (courses ?? []).map((c) => `• ${c.title}`).join("\n");
  // Mini course bought: point to the full course it introduces (Afik, 2026-12-21).
  const parentIds = (courses ?? []).filter((c) => c.kind === "mini" && c.parent_course_id).map((c) => c.parent_course_id as string);
  const { data: parents } = parentIds.length ? await db.from("courses").select("slug, title").in("id", parentIds) : { data: [] };
  const deeper = (parents ?? []).length
    ? `\n\nWant to go deeper? ${(parents ?? []).map((p) => `The full course "${p.title}" (50 lessons): ${appUrl()}/product/${p.slug}/`).join("\n")}\nIt is part of every bundle: ${appUrl()}/pricing/`
    : "";
  await sendEmail(order.customer_email, "purchase_confirmation", `Your FINAI order ${p.ref} – invoice #${invoice?.number ?? ""}`,
    `Thank you for your purchase.\n\nOrder: ${p.ref}\nInvoice: #${invoice?.number ?? ""} (download: ${appUrl()}/invoices/${invoice?.number ?? ""})\nAmount: ${paidLabel(order)}\n${isShopify || isWix || isDodo ? "Paid by card at checkout" : `Card: •••• ${p.cardLast4 ?? ""}`}\n\nCourses:\n${list}`);
  await sendEmail(order.customer_email, "access_ready", "Your courses are ready",
    `Your courses are ready in your personal area:\n${list}\n\nSign in here with this email address: ${appUrl()}/account/login/\nWe will email you a one-time sign-in link – no password needed.${deeper}`);

  if (order.affiliate_id) {
    const { data: aff } = await db.from("affiliates").select("user_id").eq("id", order.affiliate_id).maybeSingle();
    const { data: affProfile } = aff ? await db.from("profiles").select("email").eq("id", aff.user_id).maybeSingle() : { data: null };
    if (affProfile?.email) {
      await sendEmail(affProfile.email, "affiliate_new_transaction", "New approved transaction from your link",
        `A payment of ${paidLabel(order)} through your link was approved (order ${p.ref}).`);
    }
  }
  await audit(null, "order.approved", { type: "order", id: order.id }, null, { ref: p.ref, transId: p.transId });
  return "fulfilled";
}

/**
 * Refund / void / chargeback: mark the order and revoke the access it granted.
 * `moneyReturned` is set only when the processor itself reports that the money went back. Only then is
 * the customer told about a refund, never for a status set by hand (Afik, 2026-12-28).
 */
export async function reverseOrder(
  ref: string,
  newStatus: "refunded" | "chargeback",
  actor: { id: string; email: string } | null,
  { moneyReturned = false }: { moneyReturned?: boolean } = {},
) {
  const db = createAdminClient();
  const { data: order } = await db.from("orders").select("*").eq("ref", ref).maybeSingle();
  if (!order) return;
  if (order.status !== newStatus) {
    await db.from("orders").update({ status: newStatus, updated_at: new Date().toISOString() }).eq("id", order.id);
    await db.from("entitlements").update({ revoked_at: new Date().toISOString() }).eq("order_id", order.id).is("revoked_at", null);
    await sendEmail(process.env.ADMIN_ALERT_EMAIL || "support@finaisolutions.co", "admin_alert", `Order ${ref} ${newStatus}`,
      `Order ${ref} (${paidLabel(order)}, ${order.customer_email}) was marked ${newStatus}. Access revoked.`);
    await audit(actor, `order.${newStatus}`, { type: "order", id: order.id }, { status: order.status }, { status: newStatus });
  }
  // Outside the block above: staff may have marked the order by hand before the money went back.
  if (newStatus === "refunded" && moneyReturned) await confirmRefundToCustomer(order);
}

/** Once per order, however many refund events arrive. A send that failed is tried again. */
async function confirmRefundToCustomer(order: Parameters<typeof paidLabel>[0] & { ref: string; customer_email: string }) {
  const subject = `Refund for order ${order.ref}`;
  const { data: sent } = await createAdminClient().from("email_log").select("id")
    .eq("template", "refund_confirmation").eq("subject", subject).not("status", "like", "failed%").limit(1);
  if (sent?.length) return;
  await sendEmail(order.customer_email, "refund_confirmation", subject,
    `Your refund of ${paidLabel(order)} for order ${order.ref} has been processed.`);
}
