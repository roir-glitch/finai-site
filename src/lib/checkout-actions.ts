"use server";
import { headers } from "next/headers";
import { getHostedPaymentToken, hostedFormUrl } from "./authnet";
import { appUrl, authnetConfigured, dodoConfigured, serviceRoleConfigured, shopifyConfigured, wixConfigured } from "./env";
import { createDodoCheckout } from "./dodo";
import { PricingError, priceBundle, priceCourse, priceMini, type PricedItem } from "./pricing";
import { effectiveProvider, getUsdProvider, type Provider } from "./settings";
import { bundlePriceIn, toUsdCents, usdRates } from "./fx";
import { declineBlock } from "./decline-block";
import { ShopifyEmailError, createDraftCheckout, extraCurrencies } from "./shopify";
import { createAdminClient } from "./supabase/admin";
import { createWixCheckout } from "./wix";

export type StartResult =
  | { ok: true; formUrl: string; token: string }
  | { ok: true; redirectUrl: string } // Shopify, Wix or Dodo checkout page
  | { ok: false; error: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Creates a pending order and an Accept Hosted token. Prices are computed here, never taken from the browser. */
export async function startCheckout(form: FormData): Promise<StartResult> {
  if (!serviceRoleConfigured) return { ok: false, error: "Payments are not connected yet." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 254) return { ok: false, error: "Please enter a valid email address." };
  const phone = String(form.get("phone") ?? "").trim();
  const digits = phone.replace(/\D/g, "");
  if (!/^[+\d\s().-]+$/.test(phone) || digits.length < 7 || digits.length > 15) return { ok: false, error: "Please enter a valid phone number." };
  if (form.get("terms") !== "on") return { ok: false, error: "Please accept the Terms, Privacy Policy and Refund Policy." };
  // Two declined payments in 24 hours: no new payment page for this email until then (or an admin releases it).
  if (await declineBlock(email)) {
    return { ok: false, error: "This email has two declined payments in the last 24 hours, so a new payment cannot be started right now. Please try again tomorrow or contact support@finaisolutions.co." };
  }
  const marketing = form.get("marketing") === "on";
  const kind = String(form.get("kind") ?? "");
  const linkToken = String(form.get("link") ?? "") || null;
  const courseIds = form.getAll("courseIds").map(String).slice(0, 20);

  const db = createAdminClient();
  let item: PricedItem;
  let link: { id: string; affiliate_id: string | null; amount_cents: number } | null = null;
  // USD = the processor of the link, else the site switch (Back office › Processors). Another
  // currency = Shopify, except on a Dodo link (Dodo, Afik 2026-12-30). A link fixes its currency and provider.
  let currency = String(form.get("currency") ?? "USD").toUpperCase();
  let linkProvider: string | null = null;
  try {
    if (linkToken) {
      const { data: l } = await db
        .from("payment_links")
        .select("*, courses(slug), bundles(code)")
        .eq("token", linkToken)
        .maybeSingle();
      if (!l || l.status !== "active" || (l.expires_at && new Date(l.expires_at) < new Date())) {
        return { ok: false, error: "This payment link is no longer valid." };
      }
      const courseSlug = (l.courses as unknown as { slug: string } | null)?.slug;
      const bundleCode = (l.bundles as unknown as { code: string } | null)?.code;
      // Courses chosen by customer service on the link win over anything sent by the browser.
      const fixed = (l.course_ids as string[] | null | undefined) ?? [];
      item = courseSlug ? await priceCourse(courseSlug) : await priceBundle(bundleCode ?? "", fixed.length ? fixed : courseIds);
      link = { id: l.id, affiliate_id: l.affiliate_id, amount_cents: l.amount_cents };
      item.amountCents = l.amount_cents; // the link's amount (in the link's currency) was fixed when it was created
      currency = String(l.currency ?? "USD").toUpperCase();
      linkProvider = (l.provider as string | undefined) ?? "authnet";
    } else if (kind === "mini") {
      item = await priceMini(String(form.get("slug") ?? ""));
      if (currency !== "USD") return { ok: false, error: "Mini courses are priced in US dollars." };
    } else if (kind === "course") {
      return { ok: false, error: "Courses are sold in bundles. Please choose a bundle on the pricing page." };
    } else if (kind === "bundle") {
      item = await priceBundle(String(form.get("code") ?? ""), courseIds);
      if (currency !== "USD") {
        // Price in another currency: the one set in Back office › Bundles, else the USD price at
        // today's ECB rate. Never from the browser, and only currencies the Shopify store accepts.
        const [{ data: b }, accepted, fx] = await Promise.all([
          db.from("bundles").select("prices").eq("id", item.bundleId!).maybeSingle(),
          extraCurrencies(),
          usdRates(),
        ]);
        const p = accepted.includes(currency) ? bundlePriceIn({ price_cents: item.amountCents, prices: b?.prices }, currency, fx) : null;
        if (!p) return { ok: false, error: "This currency is not available for this bundle." };
        item.amountCents = p;
      }
    } else {
      return { ok: false, error: "Nothing to pay for." };
    }
  } catch (e) {
    if (e instanceof PricingError) return { ok: false, error: e.message };
    throw e;
  }

  // Wix and Dodo charge in US dollars (they convert for the customer). A Dodo payment link in another
  // currency is charged its amount converted to USD at today's rate, and Dodo's page opens in that currency.
  const chosen: Provider = link ? await effectiveProvider(linkProvider) : await getUsdProvider();
  const via: Provider = currency === "USD" || (link && chosen === "dodo") ? chosen : "shopify";
  const viaShopify = via === "shopify";
  const viaWix = via === "wix";
  const viaDodo = via === "dodo";
  if ((viaShopify && !shopifyConfigured) || (viaWix && !wixConfigured) || (viaDodo && !dodoConfigured) || (via === "authnet" && !authnetConfigured)) {
    return { ok: false, error: "This payment option is not available yet." };
  }
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "Unknown currency." };
  // Dodo in another currency: what Dodo is asked to charge, in USD (it converts back for the customer).
  const usdCents = viaDodo && currency !== "USD" ? toUsdCents(item.amountCents, currency, await usdRates()) : item.amountCents;
  if (!usdCents) return { ok: false, error: "This currency is not available right now. Please try again later." };

  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  const { data: order, error } = await db
    .from("orders")
    .insert({
      customer_email: email,
      customer_phone: phone,
      source: link ? "payment_link" : "site",
      affiliate_id: link?.affiliate_id ?? null,
      link_id: link?.id ?? null,
      bundle_id: item.bundleId,
      course_id: item.courseId,
      course_ids: item.courseIds,
      // amount_cents stays USD: for Shopify it is filled with Shopify's USD amount once paid.
      amount_cents: viaShopify ? 0 : usdCents,
      ...(viaShopify ? { provider: "shopify", currency, currency_amount_cents: item.amountCents } : {}),
      ...(viaWix ? { provider: "wix" } : {}),
      ...(viaDodo ? { provider: "dodo", ...(currency !== "USD" ? { currency, currency_amount_cents: item.amountCents } : {}) } : {}),
      customer_ip: ip,
      terms_accepted_at: new Date().toISOString(),
      marketing_consent: marketing,
    })
    .select("ref")
    .single();
  if (error || !order) return { ok: false, error: "Could not start the payment. Please try again." };

  const base = appUrl();
  if (viaShopify || viaWix || viaDodo) {
    try {
      // Course names go into the Shopify / Wix line item, so their own receipt and order list show them.
      const { data: chosen } = await db.from("courses").select("id, title").in("id", item.courseIds);
      const names = item.courseIds.map((id) => chosen?.find((c) => c.id === id)?.title).filter(Boolean);
      const title = names.length ? `${item.description.replace(/ \(\d+ courses\)$/, "")}: ${names.join(", ")}` : item.description;
      if (viaDodo) {
        const d = await createDodoCheckout({
          ref: order.ref, amountCents: usdCents, email, phone,
          billingCurrency: currency !== "USD" ? currency : null,
          paidUrl: `${base}/checkout/paid/${order.ref}/`,
          cancelUrl: `${base}/checkout/cancelled/${order.ref}/`,
        });
        const { error: saveErr } = await db.from("orders").update({ provider_checkout_id: d.sessionId }).eq("ref", order.ref);
        if (saveErr) throw new Error(`could not save the Dodo session ID (run migration 0013_wix_dodo.sql): ${saveErr.message}`);
        return { ok: true, redirectUrl: d.url };
      }
      if (viaWix) {
        const w = await createWixCheckout({
          ref: order.ref, title, amountCents: item.amountCents, email, phone,
          paidUrl: `${base}/checkout/paid/${order.ref}/`,
          cancelUrl: `${base}/checkout/cancelled/${order.ref}/`,
        });
        // The cart ID is how the paid Wix order is found again (migration 0013).
        const { error: saveErr } = await db.from("orders").update({ provider_checkout_id: w.cartId }).eq("ref", order.ref);
        if (saveErr) throw new Error(`could not save the Wix cart ID (run migration 0013_wix_dodo.sql): ${saveErr.message}`);
        return { ok: true, redirectUrl: w.url };
      }
      const redirectUrl = await createDraftCheckout({ ref: order.ref, title, amountCents: item.amountCents, currency, email, phone });
      return { ok: true, redirectUrl };
    } catch (e) {
      const why = e instanceof Error ? e.message : String(e);
      await db.from("orders").update({ status: "declined", decline_reason: `Could not open the ${viaDodo ? "Dodo" : viaWix ? "Wix" : "Shopify"} checkout: ${why}`.slice(0, 300) }).eq("ref", order.ref);
      if (e instanceof ShopifyEmailError) {
        return { ok: false, error: "The payment page did not accept this email address. Please check it, or use another email address." };
      }
      return { ok: false, error: "The payment page could not be opened. Please try again in a moment." };
    }
  }

  try {
    const token = await getHostedPaymentToken({
      ref: order.ref,
      amountCents: item.amountCents,
      description: item.description,
      email,
      customerIp: ip,
      // No query strings: Accept Hosted renders a blank page when the return URLs contain "?" or "&".
      returnUrl: `${base}/checkout/paid/${order.ref}/`,
      cancelUrl: `${base}/checkout/cancelled/${order.ref}/`,
    });
    return { ok: true, formUrl: hostedFormUrl(), token };
  } catch {
    await db.from("orders").update({ status: "declined" }).eq("ref", order.ref);
    return { ok: false, error: "The payment page could not be opened. Please try again in a moment." };
  }
}
