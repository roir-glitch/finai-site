import { requireStaff } from "@/lib/auth";
import { PageTitle, Table, td, inputCls } from "@/components/admin/ui";
import { checkAllPending, checkOrderPayment, markOrder } from "@/lib/admin-actions";
import { formatUsd } from "@/lib/format";
import { paidLabel } from "@/lib/fulfillment";
import { reconcilePendingOrders } from "@/lib/payments";
import { createAdminClient } from "@/lib/supabase/admin";

type S = { status?: string; processor?: string; source?: string; affiliate?: string; from?: string; to?: string };

// Payment processor, source and partner are separate columns (and filters), so they can be
// filtered and exported on their own (Afik, 2026-12-07).
const PROCESSOR: Record<string, string> = { authnet: "Authorize.Net", shopify: "Shopify" };
const SOURCE: Record<string, string> = { site: "Site", payment_link: "Payment link", payment_links_system: "Payment-links system" };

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
  }
  const db = createAdminClient();
  let q = db.from("orders").select("*, affiliates(name), bundles(name), courses(title)").order("created_at", { ascending: false }).limit(300);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.processor && PROCESSOR[sp.processor]) q = q.eq("provider", sp.processor);
  if (sp.source) q = q.eq("source", sp.source);
  if (sp.affiliate) q = q.eq("affiliate_id", sp.affiliate);
  if (sp.from) q = q.gte("created_at", sp.from);
  if (sp.to) q = q.lt("created_at", `${sp.to}T23:59:59Z`);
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
          <button className="btn btn-secondary btn-sm">Filter</button>
        </form>
        <form action={checkAllPending}><button className="btn btn-secondary btn-sm">Check unpaid orders now</button></form>
      </div>
      <Table head={["Date", "Ref", "Customer", "Phone", "Item", "Amount", "Status", "Processor", "Source", "Partner", "Card", "Action"]} min={1350}>
        {(orders ?? []).map((o) => {
          const st = STATUS[o.status] ?? { label: o.status, cls: "" };
          return (
            <tr key={o.ref}>
              <td className={td}>{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
              <td className={`${td} font-mono text-[12px]`}>{o.ref}</td>
              <td className={`${td} min-w-[200px] break-all`}>{o.customer_email}</td>
              <td className={`${td} whitespace-nowrap`}>{o.customer_phone ?? "—"}</td>
              <td className={td}>{(o.bundles as unknown as { name: string } | null)?.name ?? (o.courses as unknown as { title: string } | null)?.title}</td>
              <td className={`${td} whitespace-nowrap`}>
                {paidLabel(o)}
                {o.provider === "shopify" && o.status === "approved" && o.currency !== "USD" && <p className="text-[12px] text-muted">= {formatUsd(o.amount_cents)}</p>}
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
      <p className="mt-3 text-[12px] text-muted">Payments, declines and refunds are picked up automatically; unpaid orders are re-checked with Authorize.Net when this page opens. “Not paid” = the customer opened the payment page but no payment was made. Changing an order to Refunded or Chargeback revokes the customer&apos;s access and is logged; it does not move money in Authorize.Net.</p>
    </>
  );
}
