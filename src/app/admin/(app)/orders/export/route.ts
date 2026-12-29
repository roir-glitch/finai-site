import ExcelJS from "exceljs";
import { requireStaff } from "@/lib/auth";
import { FILTER_KEYS, PROCESSOR, SOURCE, ordersQuery, type OrderFilters } from "@/lib/orders-query";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { approved: "Approved", declined: "Declined", pending: "Not paid", refunded: "Refunded", chargeback: "Chargeback" };
const MAX_ROWS = 10000;

/** Back office › Orders › Export to Excel: the same filters as the page, every matching row. */
export async function GET(req: Request) {
  await requireStaff();
  const sp = new URL(req.url).searchParams;
  const f: OrderFilters = Object.fromEntries(
    FILTER_KEYS.map((k) => [k, sp.get(k) || undefined]),
  );
  const db = createAdminClient();
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; from < MAX_ROWS; from += 1000) {
    const { data, error } = await ordersQuery(db, f).range(from, from + 999);
    if (error) return new Response("Could not read orders.", { status: 500 });
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  const { data: courses } = await db.from("courses").select("id, title");
  const courseTitle = new Map((courses ?? []).map((c) => [c.id as string, c.title as string]));

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Orders", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = [
    { header: "Date (Israel time)", key: "date", width: 20 },
    { header: "Ref", key: "ref", width: 20 },
    { header: "Customer name", key: "name", width: 24 },
    { header: "Customer email", key: "email", width: 32 },
    { header: "Phone", key: "phone", width: 18 },
    { header: "Item", key: "item", width: 24 },
    { header: "Courses", key: "courses", width: 60 },
    { header: "Amount paid", key: "amount", width: 13, style: { numFmt: "#,##0.00" } },
    { header: "Currency", key: "currency", width: 10 },
    { header: "Amount USD", key: "usd", width: 13, style: { numFmt: "#,##0.00" } },
    { header: "Status", key: "status", width: 12 },
    { header: "Decline reason", key: "reason", width: 40 },
    { header: "Processor", key: "processor", width: 14 },
    { header: "Source", key: "source", width: 18 },
    { header: "Partner", key: "partner", width: 20 },
    { header: "Card", key: "card", width: 14 },
    { header: "Transaction / order ID", key: "txn", width: 22 },
  ];
  ws.getRow(1).font = { bold: true };
  ws.autoFilter = { from: "A1", to: "Q1" };

  for (const o of rows) {
    const shopify = o.provider === "shopify";
    const external = shopify || o.provider === "wix";
    const currency = (o.currency as string | null) ?? "USD";
    // Shopify always, Wix only when the customer paid in another currency: the paid amount is in currency_amount_cents.
    const paidCents = o.currency_amount_cents && (shopify || currency !== "USD") ? (o.currency_amount_cents as number) : ((o.amount_cents as number | null) ?? 0);
    ws.addRow({
      date: new Date(o.created_at as string).toLocaleString("en-GB", { timeZone: "Asia/Jerusalem" }),
      ref: o.ref,
      name: (o.customer_name as string | null) || (o.profiles as { full_name: string | null } | null)?.full_name || "",
      email: o.customer_email,
      phone: o.customer_phone ?? "",
      item: (o.bundles as { name: string } | null)?.name ?? (o.courses as { title: string } | null)?.title ?? "",
      courses: ((o.course_ids as string[] | null) ?? []).map((id) => courseTitle.get(id) ?? id).join(", "),
      amount: paidCents / 100,
      currency,
      usd: o.amount_cents ? (o.amount_cents as number) / 100 : null,
      status: STATUS[o.status as string] ?? o.status,
      reason: o.decline_reason ?? "",
      processor: PROCESSOR[(o.provider as string | null) ?? "authnet"] ?? o.provider,
      source: SOURCE[o.source as string] ?? o.source,
      partner: (o.affiliates as { name: string } | null)?.name ?? "",
      card: [o.card_brand, o.card_last4].filter(Boolean).join(" "),
      txn: (external ? o.provider_order_id : o.authnet_transaction_id) ?? "",
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  const stamp = new Date().toISOString().slice(0, 10);
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="finai-orders-${stamp}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}
