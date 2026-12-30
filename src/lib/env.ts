// Which integrations are configured. Pages degrade to a clear "not connected yet"
// state instead of crashing when a key is missing.

export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export const serviceRoleConfigured = Boolean(supabaseConfigured && process.env.SUPABASE_SERVICE_ROLE_KEY);

export const authnetConfigured = Boolean(
  process.env.AUTHORIZENET_API_LOGIN_ID && process.env.AUTHORIZENET_TRANSACTION_KEY,
);

/** Shopify flow (other currencies). Off until all three are set in Vercel. */
export const shopifyConfigured = Boolean(
  process.env.SHOPIFY_STORE_DOMAIN && process.env.SHOPIFY_CLIENT_ID && process.env.SHOPIFY_CLIENT_SECRET,
);

/** Wix flow. Off until both are set in Vercel (API key from the Wix account, ID of the Wix site). */
export const wixConfigured = Boolean(process.env.WIX_API_KEY && process.env.WIX_SITE_ID);

/** Dodo flow. Off until DODO_API_KEY is set in Vercel (dodo_live_… for real payments, dodo_test_… for test mode). */
export const dodoConfigured = Boolean(process.env.DODO_API_KEY);

export function appUrl(): string {
  const raw = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}
