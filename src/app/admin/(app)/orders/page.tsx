import { requireStaff } from "@/lib/auth";
import { PageTitle, Table, tdDense as td, inputCls } from "@/components/admin/ui";
import { checkAllPending, checkOrderPayment, markOrder } from "@/lib/admin-actions";
import { formatUsd } from "@/lib/format";
import { paidLabel } from "@/lib/fulfillment";
import { reconcilePendingOrders } from "@/lib/payments";
import { syncWixOrders } from "@/lib/wix-sync";
import { fillMissingCustomerNames } from "@/lib/customer-names";
import { FILTER_KEYS, PROCESSOR, SOURCE, ordersQuery, type OrderFilters } from "@/lib/orders-query";
import { createAdminClient } from "@/lib/supabase/admin";

type S = OrderFilters;

// Payment processor, source and partner are separate columns and filters, so they can be
// filtered and exported on their own (Afik, 2026-12-07).

// How each order status is shown to staff.
const STATUS: Record<string, { label: string; cls: string }> = {
  approved: { label: "Approved", cls: "bg-[#e6f4ea] text-[#1d7a3a]" },
  declined: { label: "Declined", cls: "bg-[#fdecec] text-[#8a1f1f]" },
  pending: { label: "Not paid", cls: "bg-[#eef0f3] text-[#4a5160]" },
  refunded: { label: "Refunded", cls: "bg-[#fff4e0] text-[#8a5a00]" },
  chargeback: { label: "Chargeback", cls: "bg-[#f3e8fd] text-[#5b2a86]" },
};

// Pending orders are checked against Authorize.Net when this page opens, at most every 2 minutes.
let lastAutoCheck = 0;

export default async function Orders({ searchParams }: { searchParams: Promise<S> }) {
  await requireStaff();
  const sp = await searchParams;
  if (Date.now() - lastAutoCheck > 120_000) {
    lastAutoCheck = Date.now();
    try { await reconcilePendingOrders(); } catch { /* the list still shows; "Check" retries */ }
    // Wix: paid, refunded and charged-back orders (this block runs at most every 2 minutes; never throws).
    await syncWixOrders({ force: true });
    try { await fillMissingCustomerNames(); } catch { /* names of older orders fill in on a later visit */ }
  }
  const db = createAdminClient();
  const q = ordersQuery(db, sp).limit(300);
  const [{ data: orders }, { data: affs }] = await Promise.all([q, db.from("affiliates").select("id, name").order("name")]);
  return (
    <>
      <PageTitle title="Orders." />
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <form className="flex flex-wrap items-end gap-3 text-[13px]">
          <label className="flex flex-col gap-1">Status<select name="status" defaultValue={sp.status ?? ""} className={inputCls}><option value="">All</option>{Object.entries(STATUS).map(([v, s]) => <option key={v} value={v}>{s.label}</option>)}</select></label>
          <label className="flex flex-col gap-1">Processor<select name="processor" defaultValue={sp.processor ?? ""} className={inputCls}><option value="">All</option>{Object.entries(PROCESSOR).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="flex flex-col gap-1">Source<select name="source" defaultValue={sp.source ?? ""} className={inputCls}><option value="">All</option>{Object.entries(SOURCE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
          <label className="flex flex-col gap-1">Partner<select name="affiliate" defaultValue={sp.affiliate ?? ""} className={inputCls}><option value="">All</option>{(affs ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="flex flex-col gap-1">From<input type="date" name="from" defaultValue={sp.from} className={inputCls} /></label>
          <label className="flex flex-col gap-1">To<input type="date" name="to" defaultValue={sp.to} className={inputCls} /></label>
          <label className="flex flex-col gap-1">Search<input type="search" name="q" defaultValue={sp.q} placeholder="Email, name, phone or Ref" className={`${inputCls} w-[230px]`} /></label>
          <button className="btn btn-secondary btn-sm">Filter</button>
          {FILTER_KEYS.some((k) => sp[k]) && <a href="/admin/orders/" className="pb-1.5 text-[13px] text-link">Clear</a>}
        </form>
        <div className="flex flex-wrap gap-2">
          <a
            href={`/admin/orders/export/?${new URLSearchParams(FILTER_KEYS.flatMap((k) => (sp[k] ? [[k, sp[k]!]] : []))).toString()}`}
            className="btn btn-secondary btn-sm"
          >
            Export to Excel
          </a>
          <form action={checkAllPending}><button className="btn btn-secondary btn-sm">Check unpaid orders now</button></form>
        </div>
      </div>
      <Table head={["Date", "Ref", "Name", "Email", "Phone", "Item", "Amount", "Status", "Processor", "Source", "Partner", "Card", "Action"]} min={1240} dense>
        {(orders ?? []).map((o) => {
          const st = STATUS[o.status] ?? { label: o.status, cls: "" };
          return (
            <tr key={o.ref}>
              <td className={td}>{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
              <td className={`${td} font-mono text-[12px]`}>{o.ref}</td>
              <td className={`${td} min-w-[120px]`}>{o.customer_name || (o.profiles as unknown as { full_name: string | null } | null)?.full_name || "—"}</td>
              <td className={`${td} min-w-[150px] [overflow-wrap:anywhere]`}>
                {/* Break a long email after the @, not in the middle of a word. */}
                {o.customer_email.split("@")[0]}{o.customer_email.includes("@") && <>@<wbr />{o.customer_email.split("@").slice(1).join("@")}</>}
              </td>
              <td className={`${td} whitespace-nowrap`}>{o.customer_phone ?? "—"}</td>
              <td className={td}>{(o.bundles as unknown as { name: string } | null)?.name ?? (o.courses as unknown as { title: string } | null)?.title}</td>
              <td className={`${td} whitespace-nowrap`}>
                {paidLabel(o)}
                {(o.provider === "shopify" || o.provider === "wix") && o.status === "approved" && o.currency !== "USD" && <p className="text-[12px] text-muted">= {formatUsd(o.amount_cents)}</p>}
              </td>
              <td className={td}>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap ${st.cls}`}>{st.label}</span>
                {o.status === "declined" && <p className="mt-1 max-w-[220px] text-[12px] text-[#8a1f1f]">{o.decline_reason ?? "Reason not recorded"}</p>}
                {o.status === "pending" && <p className="mt-1 max-w-[220px] text-[12px] text-muted">No payment found yet</p>}
              </td>
              <td className={`${td} whitespace-nowrap`}>{PROCESSOR[o.provider ?? "authnet"] ?? o.provider}</td>
              <td className={`${td} whitespace-nowrap`}>{SOURCE[o.source] ?? o.source}</td>
              <td className={td}>{(o.affiliates as unknown as { name: string } | null)?.name ?? "—"}</td>
              <td className={td}>{o.card_last4 ?? "—"}</td>
              <td className={td}>
                {o.status === "pending" && (
                  <form action={checkOrderPayment}>
                    <input type="hidden" name="ref" value={o.ref} />
                    <button className="text-[12px] text-link">Check</button>
                  </form>
                )}
                {o.status === "approved" && (
                  <form action={markOrder} className="flex flex-col items-start gap-1.5">
                    <input type="hidden" name="ref" value={o.ref} />
                    <select name="status" required defaultValue="" className={`${inputCls} h-8 w-[150px] text-[12px]`}>
                      <option value="" disabled>Change status…</option>
                      <option value="refunded">Refunded</option>
                      <option value="chargeback">Chargeback</option>
                    </select>
                    <button className="btn btn-primary btn-sm">Update</button>
                  </form>
                )}
              </td>
            </tr>
          );
        })}
      </Table>
      <p className="mt-3 text-[12px] text-muted">Payments, declines and refunds are picked up automatically; unpaid orders are re-checked with Authorize.Net when this page opens. “Not paid” = the customer opened the payment page but no payment was made. Changing an order to Refunded or Chargeback here only updates this site: the customer&apos;s access is revoked and the change is logged. It does not send money back, and the customer is not emailed. The refund email goes out only when Shopify or Authorize.Net reports a real refund.</p>
    </>
  );
}
