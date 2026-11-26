// HTTP Basic Auth check for the password-protected preview.
// Runs on the Edge runtime (middleware), so only Web APIs are used.

export const BASIC_AUTH_USER = "finai";

/** Parses an `Authorization: Basic ...` header into user and password. */
export function parseBasicAuth(header: string | null): { user: string; password: string } | null {
  if (!header) return null;
  const match = /^Basic\s+([A-Za-z0-9+/=]+)\s*$/i.exec(header);
  if (!match) return null;
  let decoded: string;
  try {
    decoded = atob(match[1]);
  } catch {
    return null;
  }
  const sep = decoded.indexOf(":");
  if (sep < 0) return null;
  return { user: decoded.slice(0, sep), password: decoded.slice(sep + 1) };
}

async function sha256(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/** Compares two strings in constant time (hashing first hides the length). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([sha256(a), sha256(b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha[i] ^ hb[i];
  return diff === 0;
}

/**
 * True when the header carries the right user and password.
 * An empty or missing expected password never matches (fail closed).
 */
export async function isAuthorized(header: string | null, expectedPassword: string | undefined): Promise<boolean> {
  if (!expectedPassword) return false;
  const creds = parseBasicAuth(header);
  if (!creds) return false;
  const [userOk, passOk] = await Promise.all([
    safeEqual(creds.user, BASIC_AUTH_USER),
    safeEqual(creds.password, expectedPassword),
  ]);
  return userOk && passOk;
}
