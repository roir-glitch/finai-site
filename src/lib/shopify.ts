import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

// Shopify as a payment processor for currencies other than USD. The customer never sees a
// Shopify storefront: our server creates a draft order with the exact amount and currency,
// and the customer pays on its checkout link (invoiceUrl). Payment and refunds come back by
// webhook (/api/shopify/webhook). Authorize.Net (USD) does not go through this file.
//
// Auth: a Dev Dashboard app on our own store. Client ID + secret are exchanged for an access
// token (client credentials grant, valid ~24h, cached here). Webhooks are signed with the
// same client secret.

const API_VERSION = "2026-10";

const shop = () => (process.env.SHOPIFY_STORE_DOMAIN ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "");

let cached: { token: string; until: number } | null = null;

async function accessToken(): Promise<string> {
  if (cached && cached.until > Date.now()) return cached.token;
  const r = await fetch(`https://${shop()}/admin/oauth/access_token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: process.env.SHOPIFY_CLIENT_ID ?? "",
      client_secret: process.env.SHOPIFY_CLIENT_SECRET ?? "",
    }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Shopify token: HTTP ${r.status}`);
  const j = (await r.json()) as { access_token?: string; expires_in?: number };
  if (!j.access_token) throw new Error("Shopify token: no access_token in the reply");
  // Renew 10 minutes before it runs out.
  cached = { token: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 3600) - 600) * 1000 };
  return j.access_token;
}

export async function shopifyGraphql<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const r = await fetch(`https://${shop()}/admin/api/${API_VERSION}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": await accessToken() },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!r.ok) throw new Error(`Shopify API: HTTP ${r.status}`);
  const j = (await r.json()) as { data?: T; errors?: { message: string }[] };
  if (j.errors?.length) throw new Error(`Shopify API: ${j.errors.map((e) => e.message).join("; ")}`);
  return j.data as T;
}

export interface ShopInfo {
  name: string;
  currencyCode: string;
  enabledPresentmentCurrencies: string[];
}

export async function shopInfo(): Promise<ShopInfo> {
  const d = await shopifyGraphql<{ shop: ShopInfo }>(`{ shop { name currencyCode enabledPresentmentCurrencies } }`);
  return d.shop;
}

/** The permissions (scopes) this app actually holds in the store. */
export async function grantedScopes(): Promise<string[]> {
  const d = await shopifyGraphql<{ currentAppInstallation: { accessScopes: { handle: string }[] } }>(
    `{ currentAppInstallation { accessScopes { handle } } }`,
  );
  return d.currentAppInstallation.accessScopes.map((a) => a.handle).sort();
}

/** Marker that ties a Shopify order back to our order (note, tag and attribute: whichever survives). */
export const REF_KEY = "finai_ref";

/** Shopify refused the customer's email (e.g. test@test.com): the customer has to fix it. */
export class ShopifyEmailError extends Error {}

export async function createDraftCheckout(input: {
  ref: string;
  title: string;
  amountCents: number;
  currency: string;
  email: string;
  phone?: string | null;
}): Promise<string> {
  // Shopify rejects the whole checkout for a phone it cannot parse (e.g. "0920…", "+0414…" or a
  // number too short for its country), so only a full international number is sent, and on a
  // phone error the checkout is opened again without it. The site keeps the phone either way.
  const phone = shopifyPhone(input.phone);
  let err = await draftOrder(input, phone);
  if (typeof err !== "string" && phone && err.some((e) => /phone/i.test(e.message))) err = await draftOrder(input, null);
  if (typeof err === "string") return err;
  const msg = `Shopify draft order: ${err.map((e) => e.message).join("; ")}`;
  if (err.some((e) => /email/i.test(e.message) || (e.field ?? []).includes("email"))) throw new ShopifyEmailError(msg);
  throw new Error(msg);
}

type UserError = { field: string[] | null; message: string };

/** Creates the draft order; returns its checkout link, or Shopify's user errors. */
async function draftOrder(
  input: { ref: string; title: string; amountCents: number; currency: string; email: string },
  phone: string | null,
): Promise<string | UserError[]> {
  const d = await shopifyGraphql<{
    draftOrderCreate: { draftOrder: { invoiceUrl: string | null } | null; userErrors: UserError[] };
  }>(
    `mutation Create($input: DraftOrderInput!) {
      draftOrderCreate(input: $input) { draftOrder { invoiceUrl } userErrors { field message } }
    }`,
    {
      input: {
        email: input.email,
        ...(phone ? { phone } : {}),
        note: `FINAI order ${input.ref}`,
        tags: ["finai", input.ref],
        customAttributes: [{ key: REF_KEY, value: input.ref }],
        presentmentCurrencyCode: input.currency,
        lineItems: [
          {
            title: input.title.slice(0, 255),
            quantity: 1,
            requiresShipping: false,
            taxable: false,
            originalUnitPriceWithCurrency: { amount: (input.amountCents / 100).toFixed(2), currencyCode: input.currency },
          },
        ],
      },
    },
  );
  const err = d.draftOrderCreate.userErrors;
  if (err.length) return err;
  const url = d.draftOrderCreate.draftOrder?.invoiceUrl;
  if (!url) throw new Error("Shopify draft order: no checkout link");
  return url;
}

/** Mark a paid Shopify order as fulfilled (courses are digital: no shipping, no Shopify email to
 * the customer). Needs the app scopes read/write_merchant_managed_fulfillment_orders.
 * Returns "fulfilled", or "nothing_open" when every fulfillment order is already closed. */
export async function fulfillShopifyOrder(shopifyOrderId: string): Promise<"fulfilled" | "nothing_open"> {
  const q = await shopifyGraphql<{ order: { fulfillmentOrders: { nodes: { id: string; status: string }[] } } | null }>(
    `query FO($id: ID!) { order(id: $id) { fulfillmentOrders(first: 10) { nodes { id status } } } }`,
    { id: `gid://shopify/Order/${shopifyOrderId}` },
  );
  const open = (q.order?.fulfillmentOrders.nodes ?? []).filter((f) => f.status === "OPEN" || f.status === "IN_PROGRESS");
  if (!open.length) return "nothing_open";
  const m = await shopifyGraphql<{ fulfillmentCreate: { userErrors: { message: string }[] } }>(
    `mutation F($fulfillment: FulfillmentInput!) { fulfillmentCreate(fulfillment: $fulfillment) { fulfillment { id } userErrors { field message } } }`,
    { fulfillment: { lineItemsByFulfillmentOrder: open.map((f) => ({ fulfillmentOrderId: f.id })), notifyCustomer: false } },
  );
  const err = m.fulfillmentCreate.userErrors;
  if (err.length) throw new Error(`Shopify fulfillment: ${err.map((e) => e.message).join("; ")}`);
  return "fulfilled";
}

/**
 * Did this refunds/create event send money back (done, or on its way)? Shopify also sends it for a
 * refund without money, e.g. an order cancelled with "refund later". When the event lists no
 * refund payment, Shopify is asked; if it cannot be reached the answer is no.
 */
export async function refundSentMoney(event: Record<string, unknown>, shopifyOrderId: string): Promise<boolean> {
  const listed = Array.isArray(event.transactions) ? (event.transactions as { kind?: string; status?: string }[]) : [];
  if (listed.some((t) => t.kind === "refund" && (t.status === "success" || t.status === "pending"))) return true;
  try {
    const d = await shopifyGraphql<{ order: { refunds: { transactions: { nodes: { kind: string; status: string }[] } }[] } | null }>(
      `query R($id: ID!) { order(id: $id) { refunds { transactions(first: 10) { nodes { kind status } } } } }`,
      { id: `gid://shopify/Order/${shopifyOrderId}` },
    );
    return (d.order?.refunds ?? []).some((r) =>
      r.transactions.nodes.some((t) => t.kind === "REFUND" && (t.status === "SUCCESS" || t.status === "PENDING")));
  } catch {
    return false;
  }
}

/** "+63 920 736 3505" → "+639207363505"; anything that is not +<country><number> → null. */
export function shopifyPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const p = raw.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null;
}

/** X-Shopify-Hmac-Sha256 = base64(HMAC-SHA256(raw body, client secret)). */
export function verifyShopifyWebhook(rawBody: string, header: string | null): boolean {
  const secret = process.env.SHOPIFY_CLIENT_SECRET ?? "";
  if (!secret || !header) return false;
  const expected = createHmac("sha256", secret).update(rawBody, "utf8").digest("base64");
  const a = Buffer.from(header);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The webhook topics this site needs, created on our store from Back office › Shopify. */
export const WEBHOOK_TOPICS = ["ORDERS_PAID", "REFUNDS_CREATE", "ORDERS_CANCELLED"] as const;

export async function registerWebhooks(callbackUrl: string): Promise<string[]> {
  const existing = await shopifyGraphql<{ webhookSubscriptions: { nodes: { topic: string; endpoint: { callbackUrl?: string } }[] } }>(
    `{ webhookSubscriptions(first: 50) { nodes { topic endpoint { ... on WebhookHttpEndpoint { callbackUrl } } } } }`,
  );
  const have = new Set(existing.webhookSubscriptions.nodes.filter((n) => n.endpoint.callbackUrl === callbackUrl).map((n) => n.topic));
  const done: string[] = [];
  for (const topic of WEBHOOK_TOPICS) {
    if (have.has(topic)) { done.push(`${topic}: already there`); continue; }
    const r = await shopifyGraphql<{ webhookSubscriptionCreate: { userErrors: { message: string }[] } }>(
      `mutation Sub($topic: WebhookSubscriptionTopic!, $sub: WebhookSubscriptionInput!) {
        webhookSubscriptionCreate(topic: $topic, webhookSubscription: $sub) { userErrors { message } }
      }`,
      { topic, sub: { callbackUrl, format: "JSON" } },
    );
    const e = r.webhookSubscriptionCreate.userErrors;
    done.push(e.length ? `${topic}: ${e.map((x) => x.message).join("; ")}` : `${topic}: created`);
  }
  return done;
}

/** Our order ref from a Shopify order payload (REST shape, as webhooks send it). */
export function refFromShopifyOrder(o: {
  note?: string | null;
  tags?: string | null;
  note_attributes?: { name: string; value: string }[] | null;
}): string | null {
  const attr = o.note_attributes?.find((a) => a.name === REF_KEY)?.value;
  if (attr && /^[A-F0-9]{16}$/.test(attr)) return attr;
  const fromNote = o.note?.match(/FINAI order ([A-F0-9]{16})/)?.[1];
  if (fromNote) return fromNote;
  const fromTag = (o.tags ?? "").split(",").map((t) => t.trim()).find((t) => /^[A-F0-9]{16}$/.test(t));
  return fromTag ?? null;
}

/** Currencies besides USD that the Shopify store accepts (empty when Shopify is not connected or not reachable). */
let currenciesCache: { at: number; list: string[] } | null = null;
const CURRENCIES_TTL_MS = 5 * 60 * 1000; // markets rarely change; saves a Shopify round trip per page

export async function extraCurrencies(): Promise<string[]> {
  if (!(process.env.SHOPIFY_STORE_DOMAIN && process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET)) return [];
  if (currenciesCache && Date.now() - currenciesCache.at < CURRENCIES_TTL_MS) return currenciesCache.list;
  try {
    const list = (await shopInfo()).enabledPresentmentCurrencies.filter((c) => c !== "USD").sort();
    currenciesCache = { at: Date.now(), list };
    return list;
  } catch {
    return [];
  }
}
