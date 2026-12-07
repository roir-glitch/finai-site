import { requireStaff } from "@/lib/auth";
import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, inputCls } from "@/components/admin/ui";
import { updateBundle } from "@/lib/admin-actions";
import { formatMoney } from "@/lib/format";
import { convertUsdCents, usdRates } from "@/lib/fx";
import { extraCurrencies } from "@/lib/shopify";
import { createAdminClient } from "@/lib/supabase/admin";

export default async function Bundles() {
  await requireStaff();
  const [{ data: bundles }, currencies, fx] = await Promise.all([
    createAdminClient().from("bundles").select("*").order("course_count"),
    extraCurrencies(),
    usdRates(),
  ]);
  return (
    <>
      <PageTitle title="Bundles." sub="The customer picks the courses at checkout. Checkout link for each bundle: /checkout/?bundle=CODE" />
      <div className="flex flex-col gap-3">
        {(bundles ?? []).map((b) => (
          <div key={b.id} className="rounded-[16px] bg-surface p-5">
            <p className="text-[13px] text-muted">{b.code} · customer picks {b.course_count} courses · <a href={`/checkout/?bundle=${b.code}`}>open checkout</a></p>
            <ActionForm action={updateBundle} className="mt-3">
              <input type="hidden" name="id" value={b.id} />
              <div className="flex flex-wrap items-center gap-4 text-[13px]">
                <label className="flex items-center gap-2">Name<input name="name" defaultValue={b.name} className={`${inputCls} w-64`} /></label>
                <label className="flex items-center gap-2">Price $<input name="price" defaultValue={(b.price_cents / 100).toFixed(2)} className={`${inputCls} w-28`} /></label>
                <label className="flex items-center gap-2">Price before discount $<input name="regular" defaultValue={b.regular_price_cents ? (b.regular_price_cents / 100).toFixed(2) : ""} placeholder="none" className={`${inputCls} w-28`} /></label>
                <label className="flex items-center gap-2">Discount %<input name="discount" defaultValue={b.discount_percent ?? ""} placeholder="none" inputMode="numeric" className={`${inputCls} w-20`} /></label>
                <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={b.active} />On sale</label>
              </div>
              {currencies.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px]">
                  <span className="text-muted">
                    Other currencies (Shopify). Empty = today&apos;s rate{fx ? ` (European Central Bank, ${fx.date})` : " (rates unavailable right now: not offered)"}:
                  </span>
                  {currencies.map((c) => {
                    const v = (b.prices as Record<string, number> | null | undefined)?.[c];
                    return (
                      <label key={c} className="flex items-center gap-2">{c}<input name={`price_${c}`} defaultValue={v ? (v / 100).toFixed(2) : ""} placeholder={(() => { const a = convertUsdCents(b.price_cents, c, fx); return a ? `auto ${formatMoney(a, c)}` : "—"; })()} className={`${inputCls} w-32`} /></label>
                    );
                  })}
                </div>
              )}
            </ActionForm>
          </div>
        ))}
      </div>
    </>
  );
}
