// Which integrations are configured. Pages degrade to a clear "not connected yet"
// state instead of crashing when a key is missing.

export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export const serviceRoleConfigured = Boolean(supabaseConfigured && process.env.SUPABASE_SERVICE_ROLE_KEY);

export const authnetConfigured = Boolean(
  process.env.AUTHORIZENET_API_LOGIN_ID && process.env.AUTHORIZENET_TRANSACTION_KEY,
);

export function appUrl(): string {
  const raw = process.env.APP_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
  return raw.replace(/\/+$/, "");
}
