import { requireStaff } from "@/lib/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, inputCls, cardCls } from "@/components/admin/ui";
import { createAffiliate, updateAffiliate } from "@/lib/admin-actions";
import { formatUsd } from "@/lib/format";
import { getUsdProvider, isAuthnetBlocked, SHOPIFY_PAUSED } from "@/lib/settings";
import { wixConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Affiliates() {
  await requireStaff();
  const [blocked, siteProvider] = await Promise.all([isAuthnetBlocked(), getUsdProvider()]);
  const db = createAdminClient();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [{ data: affs }, { data: bundles }, { data: courses }, { data: orders }] = await Promise.all([
    db.from("affiliates").select("id, name, status, allowed_bundle_ids, allowed_course_ids, provider, profiles(email)").order("created_at", { ascending: false }),
    db.from("bundles").select("id, name").order("course_count"),
    db.from("courses").select("id, title").order("sort"),
    db.from("orders").select("affiliate_id, amount_cents, created_at").eq("status", "approved").not("affiliate_id", "is", null),
  ]);
  const rev = (id: string, from?: string) => (orders ?? []).filter((o) => o.affiliate_id === id && (!from || o.created_at >= from)).reduce((s, o) => s + o.amount_cents, 0);
  return (
    <>
      <PageTitle title="Partners." sub="Partners create payment links only for the offers you allow, and see only their own transactions. Commission is outside the system; revenue is shown for reference." />
      <div className={`${cardCls} mb-8`}>
        <h2 className="text-[17px] font-semibold">New partner</h2>
        <ActionForm action={createAffiliate} submit="Create partner" className="mt-3">
          <div className="flex flex-wrap gap-3">
            <input name="name" required placeholder="Partner name" className={`${inputCls} min-w-[220px]`} />
            <input name="email" type="email" required placeholder="partner@email.com" className={`${inputCls} min-w-[260px]`} />
          </div>
        </ActionForm>
      </div>
      <div className="flex flex-col gap-6">
        {(affs ?? []).map((a) => (
          <div key={a.id} className={cardCls}>
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-[19px] font-semibold">{a.name} <span className="text-[13px] font-normal text-muted">{(a.profiles as unknown as { email: string } | null)?.email}</span></h2>
              <p className="text-[13px] text-muted">Revenue: last 30 days {formatUsd(rev(a.id, since))} · all time {formatUsd(rev(a.id))}</p>
            </div>
            <ActionForm action={updateAffiliate} className="mt-4">
              <input type="hidden" name="id" value={a.id} />
              <div className="flex flex-wrap items-center gap-6">
                <label className="flex items-center gap-2 text-[14px]"><input type="checkbox" name="active" defaultChecked={a.status === "active"} />Active</label>
                <label className="flex items-center gap-2 text-[14px]">Processor for new links
                  <select name="provider" defaultValue={a.provider === "authnet" && blocked ? siteProvider : a.provider} className={`${inputCls} w-40`}>
                    {!blocked && <option value="authnet">Authorize.Net</option>}
                    {!SHOPIFY_PAUSED && <option value="shopify">Shopify</option>}
                    {wixConfigured && <option value="wix">Wix</option>}
                    <option value="dodo">Dodo</option>
                  </select>
                </label>
              </div>
              <p className="mt-4 text-[13px] font-semibold text-muted">Allowed bundles</p>
              <div className="mt-1 flex flex-wrap gap-4">
                {(bundles ?? []).map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="bundles" value={b.id} defaultChecked={(a.allowed_bundle_ids as string[]).includes(b.id)} />{b.name}</label>
                ))}
              </div>
              <p className="mt-4 text-[13px] font-semibold text-muted">Allowed single courses</p>
              <div className="mt-1 grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                {(courses ?? []).map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" name="courses" value={c.id} defaultChecked={(a.allowed_course_ids as string[]).includes(c.id)} />{c.title}</label>
                ))}
              </div>
            </ActionForm>
          </div>
        ))}
      </div>
    </>
  );
}
