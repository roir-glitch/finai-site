import { NextResponse, type NextRequest } from "next/server";
import { audit } from "@/lib/audit";
import { serviceRoleConfigured, shopifyConfigured } from "@/lib/env";
import { fulfillApprovedPayment, reverseOrder } from "@/lib/fulfillment";
import { fulfillShopifyOrder, refFromShopifyOrder, refundSentMoney, verifyShopifyWebhook } from "@/lib/shopify";
import { createAdminClient } from "@/lib/supabase/admin";

// Shopify webhook (orders/paid, refunds/create, orders/cancelled). Exempt from the site
// password (middleware) because it carries its own HMAC signature.

const cents = (v: string | number | null | undefined) => Math.round(Number(v ?? 0) * 100);

type Money = { amount: string; currency_code: string };
interface ShopifyOrder {
  id: number;
  note?: string | null;
  tags?: string | null;
  note_attributes?: { name: string; value: string }[];
  financial_status?: string;
  phone?: string | null;
  billing_address?: { phone?: string | null; name?: string | null; first_name?: string | null; last_name?: string | null } | null;
  customer?: { first_name?: string | null; last_name?: string | null } | null;
  subtotal_price_set?: { shop_money: Money; presentment_money: Money };
}

/** Billing name the customer typed at Shopify checkout (or the customer's name). */
function shopifyOrderName(o: ShopifyOrder): string | null {
  const b = o.billing_address;
  const join = (a?: string | null, c?: string | null) => [a, c].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");
  return (b?.name ?? "").trim() || join(b?.first_name, b?.last_name) || join(o.customer?.first_name, o.customer?.last_name) || null;
}

export async function POST(req: NextRequest) {
  if (!shopifyConfigured || !serviceRoleConfigured) return NextResponse.json({ ok: false }, { status: 503 });
  const raw = await req.text();
  const topic = req.headers.get("x-shopify-topic") ?? "";
  if (!verifyShopifyWebhook(raw, req.headers.get("x-shopify-hmac-sha256"))) {
    await audit(null, "shopify.webhook.bad_signature", { type: "webhook" }, null, { topic, bytes: raw.length });
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    let result = "ignored";
    let ref: string | null = null;
    let fulfilled: string | undefined;
    let moneyReturned: boolean | undefined;
    if (topic === "orders/paid") {
      const o = body as unknown as ShopifyOrder;
      ref = refFromShopifyOrder(o);
      if (!ref) result = "no_ref";
      else if (!o.subtotal_price_set) result = "no_amount";
      else {
        result = await fulfillApprovedPayment({
          ref,
          transId: String(o.id),
          amountCents: cents(o.subtotal_price_set.shop_money.amount),
          cardLast4: null,
          cardBrand: null,
          phone: o.billing_address?.phone ?? o.phone ?? null,
          name: shopifyOrderName(o),
          shopify: {
            currency: o.subtotal_price_set.presentment_money.currency_code,
            currencyAmountCents: cents(o.subtotal_price_set.presentment_money.amount),
            usdAmountCents: cents(o.subtotal_price_set.shop_money.amount),
          },
        });
        // Course access is granted: mark the Shopify order fulfilled too. A failure here never
        // undoes the payment or the access; it is logged so it can be fixed by hand.
        if (result === "fulfilled" || result === "already_done") {
          try {
            fulfilled = await fulfillShopifyOrder(String(o.id));
          } catch (e) {
            fulfilled = `error: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300);
          }
        }
      }
    } else if (topic === "refunds/create" || topic === "orders/cancelled") {
      // refunds/create carries order_id; orders/cancelled is the order itself.
      const shopifyOrderId = String(topic === "refunds/create" ? body.order_id : body.id);
      const { data: order } = await createAdminClient()
        .from("orders").select("ref, status").eq("provider", "shopify").eq("provider_order_id", shopifyOrderId).maybeSingle();
      ref = order?.ref ?? null;
      // Only a paid order is reversed (an unpaid, cancelled draft never got access). "refunded" too: staff
      // may have marked it by hand first, and the customer is told only now that the money goes back.
      if (!order) result = "unknown_order";
      else if (order.status !== "approved" && order.status !== "refunded") result = "not_approved";
      else {
        // A cancellation alone sends no money: when it does, Shopify sends refunds/create as well.
        moneyReturned = topic === "refunds/create" && (await refundSentMoney(body, shopifyOrderId));
        await reverseOrder(order.ref, "refunded", null, { moneyReturned });
        result = "refunded";
      }
    }
    await audit(null, "shopify.webhook", { type: "order", id: ref ?? undefined }, null, { topic, result, ...(fulfilled ? { shopify_fulfillment: fulfilled } : {}), ...(moneyReturned === undefined ? {} : { money_returned: moneyReturned }) });
    return NextResponse.json({ ok: true, result });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    await audit(null, "shopify.webhook.error", { type: "webhook" }, null, { topic, message: message.slice(0, 300) });
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
