import "server-only";
import { getTransactionDetails } from "./authnet";
import { billToName } from "./payments";
import { shopifyGraphql } from "./shopify";
import { createAdminClient } from "./supabase/admin";

// Fills customer_name on paid orders made before names were saved (migration 0010), by asking
// the processor for the billing name the customer typed. A few orders per call, so opening
// Back office › Orders stays fast; "" marks an order the processor has no name for.
// Authorize.Net and Shopify are handled separately, so one failing never holds up the other.

const BATCH = 15;

// Only the order's billing address: reading order.customer needs the read_customers scope,
// which the app does not have (Shopify answers ACCESS_DENIED).
async function shopifyName(orderId: string): Promise<string | null> {
  const d = await shopifyGraphql<{ order: { billingAddress: { name: string | null } | null } | null }>(
    `query($id: ID!) { order(id: $id) { billingAddress { name } } }`,
    { id: `gid://shopify/Order/${orderId}` },
  );
  return (d.order?.billingAddress?.name ?? "").trim() || null;
}

type Row = { id: string; authnet_transaction_id: string | null; provider_order_id: string | null };

async function pending(provider: "authnet" | "shopify"): Promise<Row[]> {
  const idCol = provider === "shopify" ? "provider_order_id" : "authnet_transaction_id";
  const { data, error } = await createAdminClient()
    .from("orders")
    .select("id, authnet_transaction_id, provider_order_id")
    .is("customer_name", null)
    .eq("provider", provider)
    .not(idCol, "is", null)
    .order("created_at", { ascending: false })
    .limit(BATCH);
  return error ? [] : ((data ?? []) as Row[]); // error: e.g. migration 0010 not run yet
}

export async function fillMissingCustomerNames(): Promise<number> {
  const db = createAdminClient();
  let filled = 0;
  for (const o of await pending("authnet")) {
    try {
      const name = billToName(await getTransactionDetails(o.authnet_transaction_id!));
      await db.from("orders").update({ customer_name: name ?? "" }).eq("id", o.id);
      if (name) filled++;
    } catch { /* Authorize.Net unreachable: try again on a later visit */ }
  }
  for (const o of await pending("shopify")) {
    try {
      const name = await shopifyName(o.provider_order_id!);
      await db.from("orders").update({ customer_name: name ?? "" }).eq("id", o.id);
      if (name) filled++;
    } catch {
      // Shopify refuses customer names until the app has access to them; stop for this visit.
      break;
    }
  }
  return filled;
}
