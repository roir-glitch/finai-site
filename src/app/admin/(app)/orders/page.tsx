import { requireStaff } from "@/lib/auth";
import { PageTitle, Table, td, inputCls } from "@/components/admin/ui";
import { checkOrderPayment, markOrder } from "@/lib/admin-actions";
import { formatUsd } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";

type S = { status?: string; source?: string; affiliate?: string; from?: string; to?: string };

export default async function Orders({ searchParams }: { searchParams: Promise<S> }) {
  await requireStaff();
  const sp = await searchParams;
  const db = createAdminClient();
  let q = db.from("orders").select("ref, created_at, customer_email, amount_cents, status, source, card_last4, affiliates(name), bundles(name), courses(title)").order("created_at", { ascending: false }).limit(300);
  if (sp.status) q = q.eq("status", sp.status);
  if (sp.source) q = q.eq("source", sp.source);
  if (sp.affiliate) q = q.eq("affiliate_id", sp.affiliate);
  if (sp.from) q = q.gte("created_at", sp.from);
  if (sp.to) q = q.lt("created_at", `${sp.to}T23:59:59Z`);
  const [{ data: orders }, { data: affs }] = await Promise.all([q, db.from("affiliates").select("id, name").order("name")]);
  return (
    <>
      <PageTitle title="Orders." />
      <form className="mb-6 flex flex-wrap items-end gap-3 text-[13px]">
        <label className="flex flex-col gap-1">Status<select name="status" defaultValue={sp.status ?? ""} className={inputCls}><option value="">All</option>{["pending","approved","declined","refunded","chargeback"].map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="flex flex-col gap-1">Source<select name="source" defaultValue={sp.source ?? ""} className={inputCls}><option value="">All</option><option value="site">Site</option><option value="payment_link">Payment link</option><option value="payment_links_system">Payment-links system</option></select></label>
        <label className="flex flex-col gap-1">Partner<select name="affiliate" defaultValue={sp.affiliate ?? ""} className={inputCls}><option value="">All</option>{(affs ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
        <label className="flex flex-col gap-1">From<input type="date" name="from" defaultValue={sp.from} className={inputCls} /></label>
        <label className="flex flex-col gap-1">To<input type="date" name="to" defaultValue={sp.to} className={inputCls} /></label>
        <button className="btn btn-secondary btn-sm">Filter</button>
      </form>
      <Table head={["Date", "Ref", "Customer", "Item", "Amount", "Status", "Source / partner", "Card", ""]} min={1100}>
        {(orders ?? []).map((o) => (
          <tr key={o.ref}>
            <td className={td}>{new Date(o.created_at).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" })}</td>
            <td className={`${td} font-mono text-[12px]`}>{o.ref}</td>
            <td className={`${td} break-all`}>{o.customer_email}</td>
            <td className={td}>{(o.bundles as unknown as { name: string } | null)?.name ?? (o.courses as unknown as { title: string } | null)?.title}</td>
            <td className={td}>{formatUsd(o.amount_cents)}</td>
            <td className={td}>{o.status}</td>
            <td className={td}>{o.source}{(o.affiliates as unknown as { name: string } | null)?.name ? ` · ${(o.affiliates as unknown as { name: string }).name}` : ""}</td>
            <td className={td}>{o.card_last4 ?? "—"}</td>
            <td className={td}>
              {o.status === "pending" && (
                <form action={checkOrderPayment}>
                  <input type="hidden" name="ref" value={o.ref} />
                  <button className="text-[12px] text-link">Check payment</button>
                </form>
              )}
              {o.status === "approved" && (
                <form action={markOrder} className="flex gap-2">
                  <input type="hidden" name="ref" value={o.ref} />
                  <button name="status" value="refunded" className="text-[12px] text-link">Mark refunded</button>
                  <button name="status" value="chargeback" className="text-[12px] text-link">Chargeback</button>
                </form>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <p className="mt-3 text-[12px] text-muted">Payments and refunds are picked up automatically. “Check payment” asks Authorize.Net directly about a pending order; the result is in Logs › Audit. Marking refunded/chargeback revokes access and is logged.</p>
    </>
  );
}
