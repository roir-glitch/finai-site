import type { Metadata } from "next";
import { requireAffiliate } from "@/lib/auth";
import { formatUsd } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Partner dashboard" };
export const dynamic = "force-dynamic";

const PERIODS = { "30d": "Last 30 days", month: "This month", all: "All time" } as const;
type Period = keyof typeof PERIODS;

function range(p: Period): [string | null, string | null] {
  const now = new Date();
  if (p === "30d") return [new Date(now.getTime() - 30 * 864e5).toISOString(), null];
  if (p === "month") return [new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString(), null];
  return [null, null];
}

export default async function PartnerDashboard({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  await requireAffiliate();
  const sp = await searchParams;
  const period: Period = (sp.period as Period) in PERIODS ? (sp.period as Period) : "30d";
  const [from, to] = range(period);
  const supabase = await createClient();
  const [{ data: rev }, { data: rows }] = await Promise.all([
    supabase.rpc("affiliate_revenue", { p_from: from, p_to: to }),
    supabase.rpc("affiliate_orders", { p_from: from, p_to: to }),
  ]);
  const r = (rev as { approved_count: number; revenue_cents: number }[] | null)?.[0] ?? { approved_count: 0, revenue_cents: 0 };
  const orders = (rows ?? []) as { created_at: string; amount_cents: number; status: string; card_last4: string | null; customer_email: string; customer_phone: string | null }[];

  return (
    <>
      <h1 className="text-[40px] leading-[1.1] font-bold tracking-[-0.03em]">Dashboard.</h1>
      <nav aria-label="Period" className="mt-6 flex flex-wrap gap-2">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <a key={p} href={`?period=${p}`} aria-current={p === period ? "page" : undefined}
             className={`btn btn-sm ${p === period ? "btn-primary" : "btn-secondary"}`}>{PERIODS[p]}</a>
        ))}
      </nav>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-[20px] bg-surface p-6"><p className="text-[13px] text-muted">Revenue (approved)</p><p className="mt-1 text-[36px] font-bold tracking-[-0.02em]">{formatUsd(Number(r.revenue_cents))}</p></div>
        <div className="rounded-[20px] bg-surface p-6"><p className="text-[13px] text-muted">Approved transactions</p><p className="mt-1 text-[36px] font-bold tracking-[-0.02em]">{r.approved_count}</p></div>
      </div>
      <h2 className="mt-12 text-[24px] font-semibold tracking-[-0.01em]">Your transactions</h2>
      <div className="mt-4 overflow-x-auto rounded-[20px] bg-surface">
        <table className="w-full min-w-[640px] border-collapse text-[15px]">
          <thead><tr className="text-left text-[13px] text-muted">
            <th scope="col" className="px-5 py-4 font-medium">Date</th><th scope="col" className="px-5 py-4 font-medium">Amount</th>
            <th scope="col" className="px-5 py-4 font-medium">Status</th><th scope="col" className="px-5 py-4 font-medium">Card</th>
            <th scope="col" className="px-5 py-4 font-medium">Email</th><th scope="col" className="px-5 py-4 font-medium">Phone</th>
          </tr></thead>
          <tbody>
            {orders.length === 0 && <tr className="border-t border-line-2"><td colSpan={6} className="px-5 py-4 text-muted">No transactions in this period.</td></tr>}
            {orders.map((o, i) => (
              <tr key={i} className="border-t border-line-2">
                <td className="px-5 py-4 whitespace-nowrap">{new Date(o.created_at).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="px-5 py-4">{formatUsd(o.amount_cents)}</td>
                <td className="px-5 py-4 capitalize">{o.status}</td>
                <td className="px-5 py-4 whitespace-nowrap">{o.card_last4 ? `•••• ${o.card_last4}` : "—"}</td>
                <td className="px-5 py-4 break-all">{o.customer_email}</td>
                <td className="px-5 py-4">{o.customer_phone ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
