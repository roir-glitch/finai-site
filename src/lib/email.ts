import "server-only";
import { createAdminClient } from "./supabase/admin";

// Notification layer (docs/SPEC.md §8).
// Transport: Resend (https://resend.com) when RESEND_API_KEY and EMAIL_FROM are set,
// otherwise MOCK. Either way every message is written to email_log and is visible
// in the back office (Logs › Emails), with the delivery result in `status`.

export type Template =
  | "purchase_confirmation"
  | "access_ready"
  | "refund_confirmation"
  | "payment_failed"
  | "affiliate_new_transaction"
  | "admin_alert"
  | "marketing"
  | "contact"
  | "staff_invite"
  | "partner_invite"
  | "login_link";

export interface SendOptions {
  /** Marketing only: adds a List-Unsubscribe header so mail apps show an unsubscribe button. */
  unsubscribeUrl?: string;
  /** Where replies go (contact form: the visitor's address). */
  replyTo?: string;
  /** What Logs › Emails shows instead of the body (hides one-time sign-in links from other staff). */
  logBody?: string;
}

export const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/** Sends one email. Never throws: a failed send must not break a payment or fulfillment. */
export async function sendEmail(to: string, template: Template, subject: string, body: string, opts: SendOptions = {}) {
  let transport = "mock";
  let status = "logged";
  if (emailConfigured) {
    transport = "resend";
    status = await sendWithResend(to, subject, body, opts);
  }
  try {
    await createAdminClient().from("email_log").insert({ to_email: to, template, subject, body: opts.logBody ?? body, transport, status });
  } catch (e) {
    console.error("email_log insert failed", e instanceof Error ? e.message : e);
  }
}

async function sendWithResend(to: string, subject: string, body: string, opts: SendOptions): Promise<string> {
  const payload: Record<string, unknown> = {
    from: process.env.EMAIL_FROM,
    to: [to],
    subject,
    text: body,
    html: renderEmailHtml(subject, body),
  };
  if (opts.replyTo) payload.reply_to = opts.replyTo;
  else if (process.env.EMAIL_REPLY_TO) payload.reply_to = process.env.EMAIL_REPLY_TO;
  if (opts.unsubscribeUrl) payload.headers = { "List-Unsubscribe": `<${opts.unsubscribeUrl}>` };
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
    if (res.ok) return data.id ? `sent:${data.id}` : "sent";
    return `failed:${res.status} ${data.name ?? ""} ${data.message ?? ""}`.trim().slice(0, 300);
  } catch (e) {
    return `failed:${e instanceof Error ? e.message : "network error"}`.slice(0, 300);
  }
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Plain-text body → simple, readable HTML (escaped, links clickable, line breaks kept). */
export function renderEmailHtml(subject: string, body: string): string {
  const html = esc(body)
    .replace(/https?:\/\/[^\s<]+[^\s<.,;:)!?]/g, (u) => `<a href="${u}" style="color:#0066cc">${u}</a>`)
    .replace(/\n/g, "<br>");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
<body style="margin:0;background:#f5f5f7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#1d1d1f">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px">
<tr><td style="padding:28px 32px 8px;font-size:20px;font-weight:700">FINAI.</td></tr>
<tr><td style="padding:8px 32px 32px;font-size:16px;line-height:1.55">${html}</td></tr>
</table>
<p style="font-size:12px;color:#6e6e73;margin:16px 0 0">FINAI SOLUTIONS LLC</p>
</td></tr></table></body></html>`;
}
