import "server-only";
import { serviceRoleConfigured } from "./env";
import { createAdminClient } from "./supabase/admin";

export type Provider = "authnet" | "shopify";

/** Which processor takes USD payments on the site (Back office › Shopify). Authorize.Net unless switched. */
export async function getUsdProvider(): Promise<Provider> {
  if (!serviceRoleConfigured) return "authnet";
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
