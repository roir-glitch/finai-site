import "server-only";
import { getTransactionDetails } from "./authnet";
import { billToName } from "./payments";
import { shopifyGraphql } from "./shopify";
import { createAdminClient } from "./supabase/admin";

// Fills customer_name on paid orders made before names were saved (migration 0010), by asking
// the processor for the billing name the customer typed. A few orders per call, so opening
// Back office › Orders stays fast; "" marks an order the processor has no name for.

const BATCH = 15;

async function shopifyName(orderId: string): Promise<string | null> {
  const d = await shopifyGraphql<{ order: { billingAddress: { name: string | null } | null; customer: { displayName: string | null } | null } | null }>(
    `query($id: ID!) { order(id: $id) { billingAddress { name } customer { displayName } } }`,
    { id: `gid://shopify/Order/${orderId}` },
  );
  return (d.order?.billingAddress?.name || d.order?.customer?.displayName || "").trim() || null;
}

export async function fillMissingCustomerNames(): Promise<number> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("orders")
    .select("id, provider, authnet_transaction_id, provider_order_id")
    .is("customer_name", null)
    .or("authnet_transaction_id.not.is.null,provider_order_id.not.is.null")
    .order("created_at", { ascending: false })
    .limit(BATCH);
  if (error || !data) return 0; // e.g. migration 0010 not run yet
  let filled = 0;
  for (const o of data) {
    try {
      const name = o.provider === "shopify"
        ? (o.provider_order_id ? await shopifyName(o.provider_order_id) : null)
        : (o.authnet_transaction_id ? billToName(await getTransactionDetails(o.authnet_transaction_id)) : null);
      await db.from("orders").update({ customer_name: name ?? "" }).eq("id", o.id);
      if (name) filled++;
    } catch {
      // Processor unreachable or no access: leave it empty and try again on a later visit.
    }
  }
  return filled;
}
