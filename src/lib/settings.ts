import "server-only";
import { serviceRoleConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";

export type Provider = "authnet" | "shopify" | "wix" | "dodo";

export const PROVIDERS: Provider[] = ["authnet", "shopify", "wix", "dodo"];
export const asProvider = (v: unknown): Provider => (v === "shopify" || v === "wix" || v === "dodo" ? v : "authnet");
/** Processors that charge the USD price only (they convert for the customer themselves). */
export const usdOnly = (p: Provider) => p === "wix" || p === "dodo";
/**
 * Shopify is paused while the store is under review (Afik, 2026-12-30): not offered for new links,
 * partners or the site switch. Set to false once Shopify approves the store again.
 */
export const SHOPIFY_PAUSED = true;

/** Currencies a Dodo payment link can be in (the ones chosen for FINAI, Afik 2026-12-07); Dodo converts from USD. */
export const DODO_LINK_CURRENCIES = ["AUD", "CAD", "EUR", "GBP"];
export const PROVIDER_NAME: Record<Provider, string> = { authnet: "Authorize.Net", shopify: "Shopify", wix: "Wix", dodo: "Dodo Payments" };

/**
 * Authorize.Net closed the merchant account (Afik, 2026-12-16). While site_settings.authnet_blocked
 * is true, nothing goes through Authorize.Net: the site, payment links and partner links use the site's
 * processor (Shopify or Wix, Back office › Processors).
 * To lift it: delete the authnet_blocked row in site_settings.
 */
export async function isAuthnetBlocked(): Promise<boolean> {
  if (!serviceRoleConfigured) return false;
  const { data, error } = await createAdminClient().from("site_settings").select("value").eq("key", "authnet_blocked").maybeSingle();
  if (error || !data) return false;
  return data.value === true;
}

/**
 * Which processor takes payments on the site (Back office › Processors). Authorize.Net unless switched.
 * While Authorize.Net is blocked: the chosen processor if it is Shopify or Wix, else Shopify.
 */
export async function getUsdProvider(): Promise<Provider> {
  if (!serviceRoleConfigured) return "authnet";
  const [{ data, error }, blocked] = await Promise.all([
    createAdminClient().from("site_settings").select("value").eq("key", "usd_provider").maybeSingle(),
    isAuthnetBlocked(),
  ]);
  // Before migration 0009 the table does not exist: stay on Authorize.Net.
  const chosen = error || !data ? "authnet" : asProvider(data.value);
  return blocked && chosen === "authnet" ? "shopify" : chosen;
}

/** The processor for a link or partner: its own; while Authorize.Net is blocked, the site's processor instead. */
export async function effectiveProvider(p: unknown): Promise<Provider> {
  const v = asProvider(p);
  return v === "authnet" && (await isAuthnetBlocked()) ? getUsdProvider() : v;
}

export async function setUsdProvider(p: Provider): Promise<boolean> {
  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ key: "usd_provider", value: p, updated_at: new Date().toISOString() });
  return !error;
}
