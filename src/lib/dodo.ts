import "server-only";
import crypto from "node:crypto";
import { createAdminClient } from "./supabase/admin";

// Dodo Payments as a processor (Afik, 2026-12-30). Our server opens a Dodo checkout session for the
// exact USD price and the customer pays on Dodo's hosted page. Dodo reports payments, refunds and
// disputes to /api/dodo/webhook/ (signed, Standard Webhooks); the return page also asks Dodo directly.
//
// Setup needs only DODO_API_KEY in Vercel. "Connect Dodo" in Back office › Processors creates, through
// the API, the one product all sales use (one-time, pay-what-you-want, USD) and the webhook endpoint,
// and keeps their IDs and the webhook signing secret in site_settings (server-only table).
// A dodo_test_ key works against Dodo's test mode, a dodo_live_ key against live.

export class DodoError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

export const dodoMode = (): "test" | "live" => ((process.env.DODO_API_KEY ?? "").startsWith("dodo_test_") ? "test" : "live");
const base = () => (dodoMode() === "test" ? "https://test.dodopayments.com" : "https://live.dodopayments.com");

export async function dodoFetch<T>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const r = await fetch(`${base()}${path}`, {
    method,
    headers: { Authorization: `Bearer ${process.env.DODO_API_KEY ?? ""}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const text = await r.text();
  if (!r.ok) {
    let msg = text.slice(0, 300);
    try {
      const j = JSON.parse(text) as { message?: string; code?: string };
      msg = j.message || j.code || msg;
    } catch { /* keep the raw text */ }
    throw new DodoError(`Dodo API ${path.split("?")[0]}: HTTP ${r.status} ${msg}`.slice(0, 400), r.status);
  }
  return (text ? JSON.parse(text) : {}) as T;
}

// ---- settings (site_settings, server-only) ----

async function getSetting(key: string): Promise<string | null> {
  const { data } = await createAdminClient().from("site_settings").select("value").eq("key", key).maybeSingle();
  return typeof data?.value === "string" ? data.value : null;
}
async function setSetting(key: string, value: string): Promise<void> {
  const { error } = await createAdminClient().from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new DodoError(`could not save ${key}: ${error.message}`);
}
const productKey = () => `dodo_product_id_${dodoMode()}`;
const webhookKey = () => `dodo_webhook_${dodoMode()}`;
const secretKey = () => `dodo_webhook_secret_${dodoMode()}`;

export async function dodoStatus(): Promise<{ productId: string | null; webhookId: string | null; hasSecret: boolean }> {
  const [productId, webhookId, secret] = await Promise.all([
    process.env.DODO_PRODUCT_ID ? Promise.resolve(process.env.DODO_PRODUCT_ID) : getSetting(productKey()),
    getSetting(webhookKey()),
    process.env.DODO_WEBHOOK_SECRET ? Promise.resolve(process.env.DODO_WEBHOOK_SECRET) : getSetting(secretKey()),
  ]);
  return { productId, webhookId, hasSecret: Boolean(secret) };
}

export async function dodoWebhookSecret(): Promise<string | null> {
  return process.env.DODO_WEBHOOK_SECRET || (await getSetting(secretKey()));
}

/** The one Dodo product every sale uses; the price of each sale is set per checkout. Created once. */
export async function ensureDodoProduct(): Promise<string> {
  const existing = process.env.DODO_PRODUCT_ID || (await getSetting(productKey()));
  if (existing) return existing;
  const p = await dodoFetch<{ product_id?: string }>("/products", {
    name: "FINAI course access",
    description: "Lifetime access to FINAI SOLUTIONS online AI courses.",
    tax_category: "edtech",
    price: {
      type: "one_time_price",
      price: 100, // minimum $1; every checkout sets the real price
      currency: "USD",
      discount: 0,
      purchasing_power_parity: false,
      pay_what_you_want: true,
      suggested_price: 25000,
      // Tax (VAT / sales tax) is added on top for the customer (Afik, 2026-12-30).
      tax_inclusive: false,
    },
  });
  if (!p.product_id) throw new DodoError("Dodo product: no product_id in the reply");
  await setSetting(productKey(), p.product_id);
  return p.product_id;
}

export const DODO_EVENTS = [
  "payment.succeeded", "payment.failed",
  "refund.succeeded",
  "dispute.opened", "dispute.expired", "dispute.accepted", "dispute.cancelled", "dispute.challenged", "dispute.won", "dispute.lost",
];

/** Creates our webhook endpoint at Dodo (once) and keeps its signing secret. */
export async function ensureDodoWebhook(url: string): Promise<string> {
  let id = await getSetting(webhookKey());
  if (!id) {
    const list = await dodoFetch<{ data?: { id: string; url: string }[] }>("/webhooks?limit=100");
    id = list.data?.find((w) => w.url === url)?.id ?? null;
  }
  if (!id) {
    const w = await dodoFetch<{ id?: string }>("/webhooks", { url, description: "FINAI site", filter_types: DODO_EVENTS });
    if (!w.id) throw new DodoError("Dodo webhook: no id in the reply");
    id = w.id;
  }
  await setSetting(webhookKey(), id);
  const s = await dodoFetch<{ secret?: string }>(`/webhooks/${id}/secret`);
  if (!s.secret) throw new DodoError("Dodo webhook: no signing secret in the reply");
  await setSetting(secretKey(), s.secret);
  return id;
}

/** Dodo wants a full international phone (+<country><number>); anything else is left out. */
export function dodoPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const p = raw.replace(/[\s().-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null;
}

export async function createDodoCheckout(input: {
  ref: string;
  amountCents: number;
  email: string;
  phone?: string | null;
  /** Open Dodo's page in this currency (Adaptive Pricing converts the USD amount). */
  billingCurrency?: string | null;
  paidUrl: string;
  cancelUrl: string;
}): Promise<{ sessionId: string; url: string }> {
  const productId = await ensureDodoProduct();
  const phone = dodoPhone(input.phone);
  const s = await dodoFetch<{ session_id?: string; checkout_url?: string | null }>("/checkouts", {
    product_cart: [{ product_id: productId, quantity: 1, amount: input.amountCents }],
    // The name is typed by the customer on Dodo's page.
    customer: { email: input.email, ...(phone ? { phone_number: phone } : {}) },
    metadata: { ref: input.ref },
    ...(input.billingCurrency ? { billing_currency: input.billingCurrency } : {}),
    return_url: input.paidUrl,
    cancel_url: input.cancelUrl,
  });
  if (!s.session_id || !s.checkout_url) throw new DodoError("Dodo checkout: no session or URL in the reply");
  return { sessionId: s.session_id, url: s.checkout_url };
}

export interface DodoPayment {
  payment_id: string;
  status?: string | null;
  total_amount?: number | null;
  currency?: string | null;
  checkout_session_id?: string | null;
  metadata?: Record<string, unknown> | null;
  customer?: { email?: string | null; name?: string | null; phone_number?: string | null } | null;
  card_last_four?: string | null;
  card_network?: string | null;
  error_message?: string | null;
}

export async function dodoSession(id: string): Promise<{ payment_id?: string | null; payment_status?: string | null }> {
  return dodoFetch(`/checkouts/${id}`);
}
export async function dodoPayment(id: string): Promise<DodoPayment> {
  return dodoFetch(`/payments/${id}`);
}

/**
 * Standard Webhooks signature check: HMAC-SHA256 over "id.timestamp.body" with the base64 key
 * after "whsec_"; header holds space-separated "v1,<base64>" values. Rejects timestamps over 5 min off.
 */
export function verifyDodoSignature(raw: string, h: { id: string | null; timestamp: string | null; signature: string | null }, secret: string, now = Date.now()): boolean {
  if (!h.id || !h.timestamp || !h.signature || !secret) return false;
  const ts = Number(h.timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > 300) return false;
  const key = Buffer.from(secret.startsWith("whsec_") ? secret.slice(6) : secret, "base64");
  const expected = crypto.createHmac("sha256", key).update(`${h.id}.${h.timestamp}.${raw}`).digest();
  return h.signature.split(" ").some((part) => {
    const [v, sig] = part.split(",");
    if (v !== "v1" || !sig) return false;
    const got = Buffer.from(sig, "base64");
    return got.length === expected.length && crypto.timingSafeEqual(got, expected);
  });
}
