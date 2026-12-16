import "server-only";
import { serviceRoleConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";

export type Provider = "authnet" | "shopify";

/**
 * Authorize.Net closed the merchant account (Afik, 2026-12-16). While site_settings.authnet_blocked
 * is true, nothing goes through Authorize.Net: the site, payment links and partner links all use Shopify.
 * To lift it: delete the authnet_blocked row in site_settings.
 */
export async function isAuthnetBlocked(): Promise<boolean> {
  if (!serviceRoleConfigured) return false;
  const { data, error } = await createAdminClient().from("site_settings").select("value").eq("key", "authnet_blocked").maybeSingle();
  if (error || !data) return false;
  return data.value === true;
}

/** Which processor takes USD payments on the site (Back office › Shopify). Authorize.Net unless switched or blocked. */
export async function getUsdProvider(): Promise<Provider> {
  if (!serviceRoleConfigured) return "authnet";
  if (await isAuthnetBlocked()) return "shopify";
  const { data, error } = await createAdminClient().from("site_settings").select("value").eq("key", "usd_provider").maybeSingle();
  // Before migration 0009 the table does not exist: stay on Authorize.Net.
  if (error || !data) return "authnet";
  return data.value === "shopify" ? "shopify" : "authnet";
}

export async function setUsdProvider(p: Provider): Promise<boolean> {
  const { error } = await createAdminClient()
    .from("site_settings")
    .upsert({ key: "usd_provider", value: p, updated_at: new Date().toISOString() });
  return !error;
}
