"use server";
import { redirect } from "next/navigation";
import { supabaseConfigured } from "./env";
import { createClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { audit } from "./audit";
import { isLinkType, linkFailPath, linkNext } from "./email-link";
import { emailSignInLink } from "./sign-in-link";

export type FormState = { ok?: boolean; error?: string; message?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Email sign-in link for customers and partners. Accounts are created by purchase or by an
 * admin, never here. The reply is the same whether or not the email exists, so the form cannot
 * be used to discover customers. We send the link ourselves (2026-12-16): it opens /auth/confirm/,
 * so mail scanners cannot use it up and it works on a different device than the one that asked.
 */
export async function sendMagicLink(_: FormState, form: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { error: "Sign-in is not connected yet." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = String(form.get("next") ?? "/account/");
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address." };
  const done: FormState = { ok: true, message: "If this email has an account, a sign-in link is on its way. Check your inbox." };
  const db = createAdminClient();
  const { data: p } = await db.from("profiles").select("role, status").ilike("email", email).maybeSingle();
  if (!p || p.status !== "active" || !["customer", "affiliate"].includes(p.role)) return done;
  // At most one link a minute per address, so the form cannot flood someone's inbox.
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await db.from("email_log").select("id", { count: "exact", head: true }).eq("to_email", email).eq("template", "login_link").gte("created_at", since);
  if ((count ?? 0) > 0) return done;
  const area = p.role === "affiliate" ? "partner area" : "account";
  await emailSignInLink(email, next, "login_link", "Your FINAI sign-in link", (link) =>
    [
      `Here is your sign-in link for your FINAI SOLUTIONS ${area}:`,
      link,
      "",
      "Open it and press Continue. It works once and expires after a short time.",
      "If you did not ask for this, you can ignore this email.",
    ].join("\n"),
  );
  return done;
}

/** Staff sign-in step 1: email + password. Step 2 (TOTP) happens on /admin/mfa/. */
export async function staffPasswordSignIn(_: FormState, form: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { error: "Sign-in is not connected yet." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: "Email or password is incorrect." };
  const { data: profile } = await supabase.from("profiles").select("role, status").eq("id", data.user.id).maybeSingle();
  if (!profile || profile.status !== "active" || !["admin", "support"].includes(profile.role)) {
    await supabase.auth.signOut();
    return { error: "This account does not have back-office access." };
  }
  redirect("/admin/mfa/");
}

export async function signOut() {
  if (supabaseConfigured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/");
}

/** Invited staff choose their password (they arrive signed in from the one-time email link). */
export async function setStaffPassword(_: FormState, form: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { error: "Sign-in is not connected yet." };
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 12) return { error: "Use at least 12 characters." };
  if (password !== confirm) return { error: "The two passwords are not the same." };
  const supabase = await createClient();
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return { error: "The link has expired. Ask for a new invite." };
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: error.message };
  redirect("/admin/mfa/");
}

/** One-time email link (staff invite, partner invite, sign-in): verifies the token on button press (see /auth/confirm/) and signs in. */
export async function confirmEmailLink(form: FormData) {
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "");
  const nextRaw = String(form.get("next") ?? "");
  const next = isLinkType(type) ? linkNext(type, nextRaw) : "/account/";
  const fail = linkFailPath(next);
  if (!supabaseConfigured || !tokenHash || !isLinkType(type)) redirect(fail);
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
  if (error) {
    // The same link pressed again right after it worked (2026-12-10: Continue was sent 11 more
    // times and the last screen said "expired"). If this browser signed in moments ago, carry on.
    const { data: u } = await supabase.auth.getUser();
    const at = u.user?.last_sign_in_at ? Date.parse(u.user.last_sign_in_at) : 0;
    if (u.user && Date.now() - at < 5 * 60_000) redirect(next);
    // Keep the reason (never the token) so a failed link can be explained.
    await audit(null, "auth.link_failed", { type: "auth" }, null, { type, reason: error.message, code: error.code ?? null });
    redirect(fail);
  }
  redirect(next);
}
