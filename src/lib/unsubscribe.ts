import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { appUrl } from "./env";

// One-click unsubscribe links: the token is an HMAC of the email, so links can't be forged.
const secret = () => process.env.UNSUBSCRIBE_SECRET || `unsub:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}`;

export function unsubscribeToken(email: string): string {
  return createHmac("sha256", secret()).update(email.toLowerCase()).digest("base64url");
}

export function verifyUnsubscribe(email: string, token: string): boolean {
  const a = Buffer.from(unsubscribeToken(email));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function unsubscribeUrl(email: string): string {
  return `${appUrl()}/unsubscribe/?e=${encodeURIComponent(email)}&t=${unsubscribeToken(email)}`;
}
