import { CopyButton } from "@/components/CopyButton";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, Table, cardCls, inputCls, td } from "@/components/admin/ui";
import { createStaffLink } from "@/lib/admin-actions";
import { requireStaff } from "@/lib/auth";
import { pickableCourses } from "@/lib/catalog-db";
import { appUrl } from "@/lib/env";
import { formatMoney, formatUsd } from "@/lib/format";
import { extraCurrencies } from "@/lib/shopify";
import { DODO_LINK_CURRENCIES, getUsdProvider, isAuthnetBlocked, SHOPIFY_PAUSED } from "@/lib/settings";
import { wixConfigured } from "@/lib/env";
import { PROCESSOR } from "@/lib/orders-query";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export default async function StaffLinks() {
  await requireStaff();
  const [blocked, siteProvider] = await Promise.all([isAuthnetBlocked(), getUsdProvider()]);
  const db = createAdminClient();
  const [{ data: bundles }, { data: links }, courses, currencies] = await Promise.all([
    db.from("bundles").select("id, name, price_cents, course_count").eq("active", true).order("course_count"),
    db
      .from("payment_links")
      .select("*, bundles(name), profiles(email)")
      .is("affiliate_id", null)
      .order("created_at", { ascending: false })
      .limit(100),
    pickableCourses(),
    extraCurrencies().then(async (list) => ((await getUsdProvider()) === "dodo" ? [...new Set([...list, ...DODO_LINK_CURRENCIES])].sort() : list)),
  ]);
  const title = new Map(courses.map((c) => [c.id, c.title]));
  const groups = [...new Set(courses.map((c) => c.categoryName))];
  const base = appUrl();
  return (
    <>
      <PageTitle
        title="Payment links."
        sub="Choose a bundle, type the amount the customer will pay, and send the link. Tick the customer's courses, or tick none to let the customer pick them. Currencies other than USD always go through Shopify."
      />
      <ActionForm action={createStaffLink} submit="Create link" className={cardCls}>
        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <label className="flex items-center gap-2">
            Bundle
            <select name="bundle" required className={`${inputCls} w-72`}>
              {(bundles ?? []).map((b) => (
                <option key={b.id} value={b.id}>{b.name} (list price {formatUsd(b.price_cents)})</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Amount
            <input name="amount" required inputMode="decimal" placeholder="180" className={`${inputCls} w-28`} />
            <select name="currency" defaultValue="USD" className={`${inputCls} w-24`} aria-label="Currency">
              <option value="USD">USD</option>
              {currencies.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2">
            Pay through
            <select name="provider" defaultValue={siteProvider} className={`${inputCls} w-40`}>
              {!blocked && <option value="authnet">Authorize.Net (USD only)</option>}
              {/* Shown again once Shopify is back / Wix is connected (Afik, 2026-12-30). */}
              {!SHOPIFY_PAUSED && <option value="shopify">Shopify</option>}
              {wixConfigured && <option value="wix">Wix (USD only)</option>}
              <option value="dodo">Dodo</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            Valid for
            <select name="days" defaultValue="7" className={`${inputCls} w-32`}>
              <option value="1">1 day</option><option value="7">7 days</option><option value="30">30 days</option><option value="0">No expiry</option>
            </select>
          </label>
        </div>
        <fieldset className="mt-5">
          <legend className="text-[13px] font-semibold">Courses (optional): tick exactly as many as the bundle has ({(bundles ?? []).map((b) => `${b.name.split(" ")[0]} ${b.course_count}`).join(", ")})</legend>
          {groups.map((g) => (
            <div key={g} className="mt-3">
              <p className="text-[12px] text-muted">{g}</p>
              <div className="mt-1 grid gap-x-6 gap-y-1 text-[13px] sm:grid-cols-2 lg:grid-cols-3">
                {courses.filter((c) => c.categoryName === g).map((c) => (
                  <label key={c.id} className="flex items-center gap-2"><input type="checkbox" name="courses" value={c.id} />{c.title}</label>
                ))}
              </div>
            </div>
          ))}
        </fieldset>
      </ActionForm>
      <div className="mt-8">
        <Table head={["Created", "By", "Bundle", "Courses", "Amount", "Via", "Expires", "Link"]}>
          {(links ?? []).length === 0 && <tr><td colSpan={8} className={`${td} text-muted`}>No links yet.</td></tr>}
          {(links ?? []).map((l) => {
            const expired = l.status !== "active" || (l.expires_at && new Date(l.expires_at) < new Date());
            return (
              <tr key={l.id}>
                <td className={td}>{new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
                <td className={td}>{(l.profiles as unknown as { email: string } | null)?.email ?? "—"}</td>
                <td className={td}>{(l.bundles as unknown as { name: string } | null)?.name ?? "—"}</td>
                <td className={`${td} text-[13px]`}>{((l.course_ids as string[] | null | undefined) ?? []).map((id) => title.get(id) ?? "?").join(", ") || "Customer picks"}</td>
                <td className={td}>{formatMoney(l.amount_cents, l.currency ?? "USD")}</td>
                <td className={td}>{l.currency && l.currency !== "USD" && l.provider !== "dodo" ? "Shopify" : PROCESSOR[l.provider === "authnet" && blocked ? siteProvider : (l.provider ?? "authnet")] ?? l.provider}</td>
                <td className={td}>{expired ? "Expired" : l.expires_at ? new Date(l.expires_at).toLocaleDateString("en-GB", { timeZone: "Asia/Jerusalem" }) : "Never"}</td>
                <td className={td}>{!expired && <CopyButton text={`${base}/pay/${l.token}/`} label="Copy link" />}</td>
              </tr>
            );
          })}
        </Table>
      </div>
    </>
  );
}
