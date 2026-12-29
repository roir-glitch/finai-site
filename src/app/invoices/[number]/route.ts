import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { renderInvoicePdf } from "@/lib/invoice-pdf";
import { createClient } from "@/lib/supabase/server";

// Invoice PDF. Row-level security decides access: the customer who owns the order, or staff with 2FA.
export async function GET(_: NextRequest, { params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const n = Number(number);
  const user = await getSessionUser();
  if (!user || !Number.isInteger(n)) return new NextResponse("Not found", { status: 404 });
  const supabase = await createClient();
  const { data: inv } = await supabase
    .from("invoices")
    .select("number, created_at, orders(*, bundles(name), courses(title))")
    .eq("number", n)
    .maybeSingle();
  const o = inv?.orders as unknown as {
    ref: string; customer_email: string; customer_id: string; amount_cents: number; card_last4: string | null; status: string;
    course_ids: string[]; bundles: { name: string } | null; courses: { title: string } | null;
    provider?: string; currency?: string; currency_amount_cents?: number | null;
  } | null;
  if (!inv || !o) return new NextResponse("Not found", { status: 404 });
  const { data: titles } = await supabase.from("courses").select("title").in("id", o.course_ids);
  const { data: prof } = await supabase.from("profiles").select("full_name").eq("id", o.customer_id).maybeSingle();
  const head = o.bundles?.name ?? o.courses?.title ?? "Courses";
  const items = o.bundles ? [head, ...(titles ?? []).map((t) => `  • ${t.title}`)] : [head];
  const pdf = await renderInvoicePdf({
    number: inv.number,
    date: new Date(inv.created_at).toISOString().slice(0, 10),
    orderRef: o.ref,
    customerEmail: o.customer_email,
    customerName: prof?.full_name ?? null,
    items,
    amountCents: (o.provider === "shopify" || o.provider === "wix") && o.currency_amount_cents ? o.currency_amount_cents : o.amount_cents,
    currency: (o.provider === "shopify" || o.provider === "wix") && o.currency_amount_cents ? o.currency ?? "USD" : "USD",
    cardLast4: o.card_last4,
    status: o.status,
  });
  return new NextResponse(Buffer.from(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="FINAI-invoice-${inv.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
