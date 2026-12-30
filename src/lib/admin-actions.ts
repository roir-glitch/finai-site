"use server";
import { revalidatePath } from "next/cache";
import { audit } from "./audit";
import { requireStaff } from "./auth";
import { grantCourses, reverseOrder } from "./fulfillment";
import { createAdminClient } from "./supabase/admin";
import { reconcileOrder, reconcilePendingOrders } from "./payments";
import { appUrl, dodoConfigured, shopifyConfigured, wixConfigured } from "./env";
import { ensureDodoProduct, ensureDodoWebhook } from "./dodo";
import { syncDodoPending } from "./dodo-sync";
import { extraCurrencies, fulfillShopifyOrder, registerWebhooks } from "./shopify";
import { asProvider, DODO_LINK_CURRENCIES, effectiveProvider, getUsdProvider, PROVIDER_NAME, setUsdProvider, isAuthnetBlocked, SHOPIFY_PAUSED, usdOnly } from "./settings";
import { syncWixOrders } from "./wix-sync";
import { releaseBlock } from "./decline-block";
import { sendEmail } from "./email";
import { confirmUrl } from "./email-link";
import { emailSignInLink } from "./sign-in-link";

// Every back-office write: role + 2FA check (requireStaff) → service-role write → audit_log.

export type AdminState = { ok?: boolean; error?: string; message?: string } | null;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const cents = (v: string) => Math.round(Number(v.replace(/[^0-9.]/g, "")) * 100);

async function userIdForEmail(email: string, create: boolean): Promise<string | null> {
  const db = createAdminClient();
  const { data: p } = await db.from("profiles").select("id").ilike("email", email).maybeSingle();
  if (p) return p.id;
  if (!create) return null;
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error || !data.user) throw new Error(error?.message ?? "createUser failed");
  return data.user.id;
}

// ───────────── Courses & bundles ─────────────

export async function updateCourse(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const id = str(f, "id");
  const price = cents(str(f, "price"));
  const regular = cents(str(f, "regular"));
  if (!(price > 0) || !(regular > 0)) return { error: "Prices must be positive." };
  const db = createAdminClient();
  const { data: before } = await db.from("courses").select("price_cents, regular_price_cents, active").eq("id", id).single();
  const after = { price_cents: price, regular_price_cents: regular, active: f.get("active") === "on", updated_at: new Date().toISOString() };
  await db.from("courses").update(after).eq("id", id);
  await audit(me, "course.update", { type: "course", id }, before, after);
  revalidatePath("/admin/courses/");
  revalidatePath("/mini-courses/", "layout");
  revalidatePath("/product/[slug]", "page");
  return { ok: true, message: "Saved." };
}

export async function updateBundle(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const id = str(f, "id");
  const price = cents(str(f, "price"));
  const name = str(f, "name");
  if (!(price > 0) || !name) return { error: "Name and a positive price are required." };
  // Optional: price before discount and discount % (empty = not shown on /pricing).
  const regularRaw = str(f, "regular");
  const regular = regularRaw ? cents(regularRaw) : null;
  if (regular !== null && !(regular > price)) return { error: "Price before discount must be higher than the price, or empty." };
  const discountRaw = str(f, "discount").replace("%", "").trim();
  const discount = discountRaw ? Number(discountRaw) : null;
  if (discount !== null && !(Number.isInteger(discount) && discount >= 1 && discount <= 99))
    return { error: "Discount % must be a whole number from 1 to 99, or empty." };
  // Prices in other currencies (Shopify), from fields price_EUR, price_GBP… Empty = not offered in that currency.
  const priceFields = [...f.keys()].filter((k) => /^price_[A-Z]{3}$/.test(k));
  const prices: Record<string, number> = {};
  for (const k of priceFields) {
    const v = str(f, k);
    if (!v) continue;
    const c = cents(v);
    if (!(c > 0)) return { error: `${k.slice(6)} price must be a positive number, or empty.` };
    prices[k.slice(6)] = c;
  }
  const db = createAdminClient();
  const { data: before } = await db.from("bundles").select("*").eq("id", id).single();
  const after = {
    ...(priceFields.length ? { prices } : {}),
    name,
    price_cents: price,
    regular_price_cents: regular,
    discount_percent: discount,
    active: f.get("active") === "on",
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("bundles").update(after).eq("id", id);
  if (error) return { error: "Could not save. If migration 0005_bundle_discount.sql has not been run yet, run it first." };
  await audit(me, "bundle.update", { type: "bundle", id }, before, after);
  revalidatePath("/admin/bundles/");
  revalidatePath("/pricing/");
  revalidatePath("/");
  return { ok: true, message: "Saved." };
}

// ───────────── Affiliates ─────────────

export async function createAffiliate(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const email = str(f, "email").toLowerCase();
  const name = str(f, "name");
  if (!EMAIL.test(email) || !name) return { error: "Name and a valid email are required." };
  const db = createAdminClient();
  const uid = await userIdForEmail(email, true);
  const { data: prof } = await db.from("profiles").select("role").eq("id", uid!).single();
  if (prof && prof.role !== "customer" && prof.role !== "affiliate") return { error: "This email belongs to a staff account." };
  await db.from("profiles").update({ role: "affiliate", full_name: name }).eq("id", uid!);
  const { data: aff, error } = await db.from("affiliates").upsert({ user_id: uid!, name, status: "active" }, { onConflict: "user_id" }).select("id").single();
  if (error) return { error: "Could not create the partner." };
  await audit(me, "affiliate.create", { type: "affiliate", id: aff.id }, null, { email, name });
  revalidatePath("/admin/affiliates/");
  // Invitation with a one-time sign-in link (Afik, 2026-12-16). Creating the same email again sends a new one.
  const sent = await emailSignInLink(email, "/partners/", "partner_invite", "Your FINAI partner account", (link) =>
    [
      `Hi ${name},`,
      "",
      "You have been added as a partner of FINAI SOLUTIONS. Open this link and press Continue to sign in:",
      link,
      "",
      "The link works once and expires after a short time. After that, sign in any time at",
      `${appUrl()}/partners/login/ with ${email} and we will email you a new link.`,
    ].join("\n"),
  );
  return sent
    ? { ok: true, message: `Partner created. Invitation sent to ${email}.` }
    : { ok: true, message: `Partner created, but the invitation email could not be sent. They can sign in at /partners/login/ with ${email}.` };
}

export async function updateAffiliate(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const id = str(f, "id");
  const db = createAdminClient();
  const { data: before } = await db.from("affiliates").select("status, allowed_bundle_ids, allowed_course_ids, provider, user_id").eq("id", id).single();
  if (!before) return { error: "Partner not found." };
  const after = {
    status: f.get("active") === "on" ? "active" : "suspended",
    allowed_bundle_ids: f.getAll("bundles").map(String),
    allowed_course_ids: f.getAll("courses").map(String),
    provider: await effectiveProvider(str(f, "provider")),
  };
  if (after.provider === "shopify" && SHOPIFY_PAUSED) return { error: "Shopify is paused while the store is under review." };
  if (after.provider === "wix" && !wixConfigured) return { error: "Wix is not connected yet. Check Back office › Processors." };
  if (after.provider === "dodo" && !dodoConfigured) return { error: "Dodo is not connected yet. Check Back office › Processors." };
  await db.from("affiliates").update(after).eq("id", id);
  await db.from("profiles").update({ status: after.status }).eq("id", before.user_id);
  if (after.status === "suspended") await db.from("payment_links").update({ status: "disabled" }).eq("affiliate_id", id);
  await audit(me, "affiliate.update", { type: "affiliate", id }, before, after);
  revalidatePath("/admin/affiliates/");
  return { ok: true, message: "Saved." };
}

// ───────────── Customers & access ─────────────

/** Gives a customer access without payment (testing, goodwill). Logged in audit_log. */
export async function grantAccess(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff();
  const email = str(f, "email").toLowerCase();
  const courseIds = f.getAll("courses").map(String);
  const note = str(f, "note") || "Granted in back office";
  if (!EMAIL.test(email) || courseIds.length === 0) return { error: "A valid email and at least one course are required." };
  const uid = await userIdForEmail(email, true);
  const { data: prof } = await createAdminClient().from("profiles").select("role").eq("id", uid!).single();
  if (prof?.role !== "customer") return { error: "Access can only be granted to customer accounts." };
  await grantCourses(uid!, courseIds, null, me.id, note);
  await audit(me, "entitlement.grant", { type: "customer", id: uid! }, null, { courseIds, note });
  revalidatePath("/admin/customers/");
  return { ok: true, message: `Access granted to ${email}. They sign in at /account/login/.` };
}

export async function revokeAccess(f: FormData) {
  const me = await requireStaff();
  const customerId = str(f, "customer");
  const courseId = str(f, "course");
  await createAdminClient().from("entitlements").update({ revoked_at: new Date().toISOString() }).eq("customer_id", customerId).eq("course_id", courseId);
  await audit(me, "entitlement.revoke", { type: "customer", id: customerId }, null, { courseId });
  revalidatePath("/admin/customers/");
}

/** Undoes a revoke: the same entitlement becomes active again (original order and note kept). */
export async function restoreAccess(f: FormData) {
  const me = await requireStaff();
  const customerId = str(f, "customer");
  const courseId = str(f, "course");
  await createAdminClient().from("entitlements").update({ revoked_at: null }).eq("customer_id", customerId).eq("course_id", courseId);
  await audit(me, "entitlement.restore", { type: "customer", id: customerId }, null, { courseId });
  revalidatePath("/admin/customers/");
}

// ───────────── Orders ─────────────

export async function markOrder(f: FormData) {
  const me = await requireStaff({ admin: true });
  const ref = str(f, "ref");
  const status = str(f, "status");
  if (status !== "refunded" && status !== "chargeback") return;
  await reverseOrder(ref, status, me);
  revalidatePath("/admin/orders/");
}

/** Asks Authorize.Net whether a pending order was paid, and fulfills it if so. */
/** "Check all pending" button: one Authorize.Net listing for every pending order of the last 3 days. */
export async function checkAllPending(): Promise<void> {
  const me = await requireStaff();
  const [result, wix, dodo] = await Promise.all([reconcilePendingOrders(), syncWixOrders({ force: true }), syncDodoPending()]);
  await audit(me, "order.check_all_pending", { type: "orders" }, null, { ...result, wix, dodo });
  revalidatePath("/admin/orders/");
}

export async function checkOrderPayment(f: FormData) {
  const me = await requireStaff();
  const ref = str(f, "ref");
  const result = await reconcileOrder(ref, { force: true });
  await audit(me, "order.check_payment", { type: "order", id: ref }, null, { result });
  revalidatePath("/admin/orders/");
}

// ───────────── Staff ─────────────

export async function setStaff(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role");
  if (!EMAIL.test(email) || !["support", "admin", "customer"].includes(role)) return { error: "Valid email and role required." };
  const uid = await userIdForEmail(email, false);
  if (!uid) return { error: "Create the user first in Supabase (Authentication → Add user, with a password), then set the role here." };
  if (uid === me.id) return { error: "You cannot change your own role." };
  const db = createAdminClient();
  const { data: before } = await db.from("profiles").select("role").eq("id", uid).single();
  await db.from("profiles").update({ role }).eq("id", uid);
  await audit(me, "staff.role", { type: "profile", id: uid }, before, { role });
  revalidatePath("/admin/staff/");
  return { ok: true, message: role === "customer" ? "Back-office access removed." : `Role set to ${role}. They set up 2FA on first sign-in.` };
}

/**
 * Invite a new staff member by email (Afik, 2026-12-09): creates the account if needed, sets the
 * role, and emails a one-time link to choose a password. 2FA is set up on their first sign-in.
 * The link is hidden in Logs › Emails so other staff cannot use it.
 */
export async function inviteStaff(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const email = str(f, "email").toLowerCase();
  const role = str(f, "role");
  if (!EMAIL.test(email) || !["support", "admin"].includes(role)) return { error: "Valid email and role required." };
  if (email === me.email.toLowerCase()) return { error: "You cannot invite yourself." };
  const db = createAdminClient();
  let uid: string | null;
  try {
    uid = await userIdForEmail(email, true);
  } catch {
    return { error: "Could not create the account." };
  }
  const { data: before } = await db.from("profiles").select("role, status").eq("id", uid!).single();
  await db.from("profiles").update({ role, status: "active" }).eq("id", uid!);
  const { data: link, error } = await db.auth.admin.generateLink({ type: "recovery", email });
  const token = link?.properties?.hashed_token;
  if (error || !token) return { error: "The role is set, but the invite link could not be created. Try again." };
  const url = confirmUrl(appUrl(), token, "recovery", "/admin/set-password/");
  const lines = (l: string) => [
    `You have been invited to the FINAI SOLUTIONS back office as ${role}.`,
    "",
    "1. Open this link and choose a password:",
    l,
    "",
    "2. Then set up two-step verification with an authenticator app (for example Google Authenticator).",
    "",
    `After that, sign in at ${appUrl()}/admin/login/ with ${email}.`,
    "",
    "The link works once and expires after a short time. If it no longer works, ask for a new invite.",
  ].join("\n");
  await sendEmail(email, "staff_invite", "Your FINAI back office invitation", lines(url), { logBody: lines("[one-time link hidden]") });
  await audit(me, "staff.invite", { type: "profile", id: uid! }, before, { email, role });
  revalidatePath("/admin/staff/");
  return { ok: true, message: `Invitation sent to ${email} as ${role}.` };
}

// ───────────── Payment links (staff) ─────────────

/** Customer service creates a payment link for a bundle at any amount (as on the old pay page). */
export async function createStaffLink(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff();
  const bundleId = str(f, "bundle");
  const amount = cents(str(f, "amount"));
  const days = Number(str(f, "days"));
  const currency = (str(f, "currency") || "USD").toUpperCase();
  // USD: the provider chosen here. Another currency: Dodo when the site runs on Dodo (it converts from
  // USD for the customer, Afik 2026-12-30), else Shopify. Wix charges USD only.
  const siteProvider = await getUsdProvider();
  const provider = currency !== "USD" ? (siteProvider === "dodo" ? "dodo" : "shopify") : await effectiveProvider(str(f, "provider"));
  if (!(amount > 0)) return { error: "Enter an amount, for example 180." };
  if (provider === "shopify" && SHOPIFY_PAUSED) return { error: "Shopify is paused while the store is under review. Choose Dodo." };
  if (provider === "shopify" && !shopifyConfigured) return { error: "Shopify is not connected yet. Check Back office › Processors." };
  if (provider === "wix" && !wixConfigured) return { error: "Wix is not connected yet. Check Back office › Processors." };
  if (provider === "dodo" && !dodoConfigured) return { error: "Dodo is not connected yet. Check Back office › Processors." };
  const currencyOk = provider === "dodo" ? DODO_LINK_CURRENCIES.includes(currency) : shopifyConfigured && (await extraCurrencies()).includes(currency);
  if (currency !== "USD" && !currencyOk) {
    return { error: `${currency} is not enabled. Check Back office › Processors.` };
  }
  const db = createAdminClient();
  const { data: b } = await db.from("bundles").select("id, name, code, course_count, active").eq("id", bundleId).maybeSingle();
  if (!b?.active) return { error: "Choose a bundle that is on sale." };
  // Optional: the exact courses for this customer. None ticked = the customer picks them.
  const picked = [...new Set(f.getAll("courses").map(String))];
  if (picked.length) {
    if (picked.length !== b.course_count) return { error: `${b.name}: tick exactly ${b.course_count} courses, or none to let the customer choose.` };
    const { data: ok } = await db.from("courses").select("id").in("id", picked).eq("active", true);
    if ((ok?.length ?? 0) !== picked.length) return { error: "One of the ticked courses is not available." };
  }
  const expires_at = [1, 7, 30].includes(days) ? new Date(Date.now() + days * 864e5).toISOString() : null;
  const row = {
    bundle_id: b.id, amount_cents: amount, created_by: me.id, expires_at,
    ...(picked.length ? { course_ids: picked } : {}),
    ...(currency !== "USD" ? { currency } : {}),
    ...(provider !== "authnet" ? { provider } : {}),
  };
  const { data: link, error } = await db.from("payment_links").insert(row).select("id, token").single();
  if (error || !link) {
    return { error: "Could not create the link. If a Supabase migration (0006, 0008, 0009 or 0013) has not been run yet, run it first." };
  }
  await audit(me, "payment_link.create", { type: "payment_link", id: link.id }, null, { bundle: b.name, amount_cents: amount, currency, provider, expires_at, course_ids: picked });
  revalidatePath("/admin/links/");
  return { ok: true, message: "Link created. Copy it from the list below." };
}

// ───────────── Shopify ─────────────

/** Creates the payment and refund webhooks on our Shopify store (safe to press again). */
export async function connectShopifyWebhooks(): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  if (!shopifyConfigured) return { error: "Shopify is not connected: add the three SHOPIFY_ settings in Vercel first." };
  try {
    const done = await registerWebhooks(`${appUrl()}/api/shopify/webhook/`);
    await audit(me, "shopify.webhooks", { type: "shopify" }, null, { done });
    return { ok: true, message: done.join(" · ") };
  } catch (e) {
    return { error: e instanceof Error ? e.message.slice(0, 300) : "Could not reach Shopify." };
  }
}

/** Back office › Shopify: mark every paid Shopify order (last 90 days) fulfilled in Shopify.
 * Safe to press again: orders already fulfilled are skipped. */
export async function fulfillShopifyOrders(): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  if (!shopifyConfigured) return { error: "Shopify is not connected." };
  const since = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
  const { data: rows } = await createAdminClient()
    .from("orders").select("ref, provider_order_id")
    .eq("provider", "shopify").eq("status", "approved").not("provider_order_id", "is", null)
    .gte("created_at", since).limit(200);
  let fulfilled = 0, already = 0;
  const failed: string[] = [];
  for (const r of rows ?? []) {
    try {
      const res = await fulfillShopifyOrder(String(r.provider_order_id));
      if (res === "fulfilled") fulfilled++; else already++;
    } catch (e) {
      failed.push(`${r.ref}: ${e instanceof Error ? e.message : String(e)}`.slice(0, 200));
    }
  }
  await audit(me, "shopify.fulfill_paid", { type: "shopify" }, null, { fulfilled, already, failed });
  if (failed.length) return { error: `Fulfilled ${fulfilled}, already done ${already}, failed ${failed.length}: ${failed[0]}` };
  return { ok: true, message: `Marked fulfilled: ${fulfilled}. Already fulfilled: ${already}.` };
}

/** Back office › Processors: which processor takes USD payments on the site. */
export async function saveUsdProvider(_: AdminState, f: FormData): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  const p = asProvider(str(f, "usd_provider"));
  if (p === "authnet" && (await isAuthnetBlocked())) return { error: "Authorize.Net is blocked (the merchant account was closed on 2026-12-16). Choose another processor." };
  if (p === "shopify" && SHOPIFY_PAUSED) return { error: "Shopify is paused while the store is under review." };
  if (p === "shopify" && !shopifyConfigured) return { error: "Connect Shopify first." };
  if (p === "wix" && !wixConfigured) return { error: "Connect Wix first: add WIX_API_KEY and WIX_SITE_ID in Vercel." };
  if (p === "dodo" && !dodoConfigured) return { error: "Connect Dodo first: add DODO_API_KEY in Vercel, then press Connect Dodo." };
  if (!(await setUsdProvider(p))) return { error: "Could not save. If migration 0009_payment_provider.sql has not been run yet, run it first." };
  await audit(me, "settings.usd_provider", { type: "settings" }, null, { usd_provider: p });
  revalidatePath("/admin/shopify/");
  return { ok: true, message: `USD payments on the site now go through ${PROVIDER_NAME[p]}.${usdOnly(p) ? " The checkout page now offers USD only." : ""}` };
}

/** Back office › Processors: create the Dodo product and webhook endpoint (safe to press again). */
export async function connectDodo(): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  if (!dodoConfigured) return { error: "Add DODO_API_KEY in Vercel first, then redeploy." };
  try {
    const productId = await ensureDodoProduct();
    const webhookId = await ensureDodoWebhook(`${appUrl()}/api/dodo/webhook/`);
    await audit(me, "dodo.connect", { type: "dodo" }, null, { productId, webhookId });
    revalidatePath("/admin/shopify/");
    return { ok: true, message: "Dodo connected: product and webhook are set up." };
  } catch (e) {
    const why = e instanceof Error ? e.message : String(e);
    return { error: `Could not connect Dodo: ${why}`.slice(0, 400) };
  }
}

/** Back office › Processors: ask Wix now about unpaid, refunded and charged-back Wix orders. */
export async function checkWixPayments(): Promise<AdminState> {
  const me = await requireStaff({ admin: true });
  if (!wixConfigured) return { error: "Wix is not connected." };
  const r = await syncWixOrders({ force: true });
  await audit(me, "wix.check", { type: "wix" }, null, r);
  revalidatePath("/admin/orders/");
  if (r.error) return { error: `Could not reach Wix: ${r.error}` };
  return { ok: true, message: `Paid and fulfilled: ${r.approved}. Refunded: ${r.refunded}. Chargebacks: ${r.chargebacks}.` };
}

/** Back office › Blocked: an admin lets an email pay again before its 24 hours are up. */
export async function releaseDeclineBlock(f: FormData): Promise<void> {
  const me = await requireStaff({ admin: true });
  const email = str(f, "email").toLowerCase();
  if (!email) return;
  if (await releaseBlock(email)) await audit(me, "block.release", { type: "customer" }, null, { email });
  revalidatePath("/admin/blocked/");
}
