import "server-only";

// Wix as a payment processor (Afik, 2026-12-29). The customer never sees a Wix store: our server
// creates a Wix cart with one custom item at the exact price, and the customer pays on Wix's
// hosted checkout page. We then find the paid Wix order by the cart's ID (in Wix eCommerce the
// cart ID is the checkout ID), so no Wix app or webhook is needed.
//
// Auth: an API key from the Wix account (Settings › API Keys) with eCommerce and Orders
// permissions, plus the Wix site ID. Amounts are in the Wix site's currency (USD).

const BASE = "https://www.wixapis.com";

export class WixError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export async function wixFetch<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const r = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      Authorization: process.env.WIX_API_KEY ?? "",
      "wix-site-id": process.env.WIX_SITE_ID ?? "",
      "Content-Type": "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await r.text();
  if (!r.ok) {
    // Wix error bodies carry a message (and sometimes details); never the API key.
    let msg = text.slice(0, 300);
    try {
      const j = JSON.parse(text) as { message?: string; details?: { applicationError?: { description?: string } } };
      msg = j.details?.applicationError?.description || j.message || msg;
    } catch { /* keep the raw text */ }
    throw new WixError(`Wix API ${path.split("?")[0]}: HTTP ${r.status} ${msg}`.slice(0, 400), r.status);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

type Price = { amount?: string | null } | null | undefined;

export interface WixOrder {
  id: string;
  number?: string | number | null;
  checkoutId?: string | null;
  paymentStatus?: string | null;
  status?: string | null;
  currency?: string | null;
  priceSummary?: { total?: Price } | null;
  buyerInfo?: { email?: string | null } | null;
  billingInfo?: { contactDetails?: { firstName?: string | null; lastName?: string | null; phone?: string | null } | null } | null;
  balanceSummary?: { chargeback?: Price; chargebackReversal?: Price; refunded?: Price } | null;
}

/** "250", "250.5", "250.00" → 25000 cents; anything else → 0. */
export function wixCents(p: Price): number {
  const n = Number(p?.amount ?? 0);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export const isWixPaid = (o: WixOrder) => o.paymentStatus === "PAID";
export const isWixRefunded = (o: WixOrder) => o.paymentStatus === "FULLY_REFUNDED" || o.paymentStatus === "PARTIALLY_REFUNDED";
/** Any chargeback on the order. The order stays marked chargeback whatever the dispute outcome (Afik, 2026-12-18). */
export const hasWixChargeback = (o: WixOrder) => wixCents(o.balanceSummary?.chargeback) > 0;

/** Billing name the customer typed at Wix checkout. */
export function wixOrderName(o: WixOrder): string | null {
  const c = o.billingInfo?.contactDetails;
  const n = [c?.firstName, c?.lastName].map((x) => (x ?? "").trim()).filter(Boolean).join(" ");
  return n || null;
}

/** Wix wants a full international phone (+<country><number>); anything else is left out (the site keeps it). */
export function wixPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const p = raw.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null;
}

/**
 * Creates the Wix cart for one order and returns the page where the customer pays.
 * After payment Wix sends the customer to `paidUrl`; if they leave, to `cancelUrl`.
 */
export async function createWixCheckout(input: {
  ref: string;
  title: string;
  amountCents: number;
  email: string;
  phone?: string | null;
  paidUrl: string;
  cancelUrl: string;
}): Promise<{ cartId: string; url: string }> {
  const phone = wixPhone(input.phone);
  const created = await wixFetch<{ cart?: { id?: string } }>("/ecom/v2/carts", {
    cart: {
      note: `FINAI order ${input.ref}`,
      source: { channelType: "WEB" },
      customerInfo: { email: input.email, ...(phone ? { phone } : {}) },
    },
    customItems: [
      {
        name: { original: input.title.slice(0, 200) },
        quantityInfo: { requestedQuantity: 1 },
        pricing: { price: { amount: (input.amountCents / 100).toFixed(2) } },
        attributes: {
          itemType: { preset: "DIGITAL" },
          descriptionLines: [{ name: { original: "FINAI order" }, plainText: { original: input.ref } }],
        },
      },
    ],
  });
  const cartId = created.cart?.id;
  if (!cartId) throw new WixError("Wix cart: no cart ID in the reply");

  // Preferred: a redirect session, so Wix sends the customer back to our own thank-you page.
  // If this API is not available for the key, fall back to the plain Wix checkout page.
  for (const path of ["/headless/v1/redirect-session", "/redirect-session/v1/redirect-session"]) {
    try {
      const s = await wixFetch<{ redirectSession?: { fullUrl?: string } }>(path, {
        ecomCheckout: { checkoutId: cartId },
        callbacks: { thankYouPageUrl: input.paidUrl, postFlowUrl: input.cancelUrl },
      });
      if (s.redirectSession?.fullUrl) return { cartId, url: s.redirectSession.fullUrl };
    } catch {
      // try the next way
    }
  }
  const c = await wixFetch<{ checkoutUrl?: string }>(`/ecom/v2/carts/${cartId}/get-checkout-url`, {});
  if (!c.checkoutUrl) throw new WixError("Wix checkout: no checkout URL in the reply");
  return { cartId, url: c.checkoutUrl };
}

async function searchOrders(filter: Record<string, unknown>): Promise<WixOrder[]> {
  const r = await wixFetch<{ orders?: WixOrder[] }>("/ecom/v1/orders/search", {
    search: { filter, cursorPaging: { limit: 100 } },
  });
  return r.orders ?? [];
}

/** Wix orders created from these carts (checkout IDs), keyed by cart ID. */
export async function wixOrdersByCart(cartIds: string[]): Promise<Map<string, WixOrder>> {
  const out = new Map<string, WixOrder>();
  for (let i = 0; i < cartIds.length; i += 100) {
    const ids = cartIds.slice(i, i + 100);
    for (const o of await searchOrders({ checkoutId: { $in: ids } })) {
      if (!o.checkoutId) continue;
      // Keep the paid one if a cart somehow has more than one order.
      const prev = out.get(o.checkoutId);
      if (!prev || (!isWixPaid(prev) && isWixPaid(o))) out.set(o.checkoutId, o);
    }
  }
  return out;
}

/** Wix orders by their own IDs (for refunds and chargebacks on paid orders). */
export async function wixOrdersById(orderIds: string[]): Promise<Map<string, WixOrder>> {
  const out = new Map<string, WixOrder>();
  for (let i = 0; i < orderIds.length; i += 100) {
    for (const o of await searchOrders({ id: { $in: orderIds.slice(i, i + 100) } })) out.set(o.id, o);
  }
  return out;
}

/** Back office check: can we reach the Wix site with this key? */
export async function wixConnectionCheck(): Promise<void> {
  await wixFetch("/ecom/v1/orders/search", { search: { cursorPaging: { limit: 1 } } });
}
