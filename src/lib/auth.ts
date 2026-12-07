import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { supabaseConfigured } from "./env";
import { createClient } from "./supabase/server";

export type Role = "customer" | "affiliate" | "support" | "admin";

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  status: "active" | "suspended";
  aal: "aal1" | "aal2" | null;
  fullName: string | null;
}

/** The signed-in user with their profile role, or null. Cached per request, so the layout and
 * the page share one lookup instead of asking the database twice. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  if (!supabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase
    .from("profiles")
    .select("role, status, full_name, email")
    .eq("id", data.user.id)
    .maybeSingle();
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return {
    id: data.user.id,
    email: profile?.email ?? data.user.email ?? "",
    role: (profile?.role as Role) ?? "customer",
    status: (profile?.status as "active" | "suspended") ?? "active",
    aal: (aal?.currentLevel as "aal1" | "aal2" | null) ?? null,
    fullName: profile?.full_name ?? null,
  };
});

/** Customer area: any active signed-in user who is not staff/affiliate-only. */
export async function requireCustomer(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u || u.status !== "active") redirect("/account/login/");
  if (u.role !== "customer") redirect(u.role === "affiliate" ? "/partners/" : "/admin/");
  return u;
}

export async function requireAffiliate(): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u || u.status !== "active") redirect("/partners/login/");
  if (u.role !== "affiliate") redirect("/partners/login/?error=role");
  return u;
}

/** Staff pages: support/admin AND a 2FA-verified session (aal2). */
export async function requireStaff(opts: { admin?: boolean } = {}): Promise<SessionUser> {
  const u = await getSessionUser();
  if (!u || u.status !== "active") redirect("/admin/login/");
  if (u.role !== "admin" && u.role !== "support") redirect("/admin/login/?error=role");
  if (u.aal !== "aal2") redirect("/admin/mfa/");
  if (opts.admin && u.role !== "admin") redirect("/admin/?error=forbidden");
  return u;
}
