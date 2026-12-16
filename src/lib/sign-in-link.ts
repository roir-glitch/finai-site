import "server-only";
import { sendEmail, type Template } from "./email";
import { confirmUrl, linkNext } from "./email-link";
import { appUrl } from "./env";
import { createAdminClient } from "./supabase/admin";

/**
 * Emails a one-time sign-in link for an existing account (customer or partner). The link opens
 * /auth/confirm/ on this site, works in any browser or device, and is hidden in Logs › Emails.
 * Returns false when the link could not be created.
 */
export async function emailSignInLink(
  email: string,
  next: string,
  template: Template,
  subject: string,
  text: (link: string) => string,
): Promise<boolean> {
  const db = createAdminClient();
  const { data, error } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const token = data?.properties?.hashed_token;
  if (error || !token) return false;
  const url = confirmUrl(appUrl(), token, "magiclink", linkNext("magiclink", next));
  await sendEmail(email, template, subject, text(url), { logBody: text("[one-time link hidden]") });
  return true;
}
