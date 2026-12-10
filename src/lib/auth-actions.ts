"use server";
import { redirect } from "next/navigation";
import { appUrl, supabaseConfigured } from "./env";
import { createClient } from "./supabase/server";
import { audit } from "./audit";

export type FormState = { ok?: boolean; error?: string; message?: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Email magic link for customers and affiliates. Accounts are created by purchase or by an
 * admin, never here (shouldCreateUser: false). The reply is the same whether or not the
 * email exists, so the form cannot be used to discover customers.
 */
export async function sendMagicLink(_: FormState, form: FormData): Promise<FormState> {
  if (!supabaseConfigured) return { error: "Sign-in is not connected yet." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const next = String(form.get("next") ?? "/account/");
  if (!EMAIL.test(email)) return { error: "Please enter a valid email address." };
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/account/";
  const supabase = await createClient();
  await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: `${appUrl()}/auth/callback/?next=${encodeURIComponent(safeNext)}` },
  });
  return { ok: true, message: "If this email has an account, a sign-in link is on its way. Check your inbox." };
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

/** Staff invite link: verifies the one-time token (on button press, see /auth/confirm/) and signs in. */
export async function confirmEmailLink(form: FormData) {
  const tokenHash = String(form.get("token_hash") ?? "");
  const type = String(form.get("type") ?? "");
  const nextRaw = String(form.get("next") ?? "");
  const next = ["/admin/set-password/", "/account/"].includes(nextRaw) ? nextRaw : "/account/";
  const fail = next.startsWith("/admin/") ? "/admin/login/?error=link" : "/account/login/?error=link";
  if (!supabaseConfigured || !tokenHash || !["recovery", "invite", "magiclink"].includes(type)) redirect(fail);
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({ type: type as "recovery" | "invite" | "magiclink", token_hash: tokenHash });
  if (error) {
    // Keep the reason (never the token) so a failed invite can be explained.
    await audit(null, "auth.link_failed", { type: "auth" }, null, { type, reason: error.message, code: error.code ?? null });
    redirect(fail);
  }
  redirect(next);
}
