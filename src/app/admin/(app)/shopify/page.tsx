import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, cardCls } from "@/components/admin/ui";
import { connectShopifyWebhooks } from "@/lib/admin-actions";
import { requireStaff } from "@/lib/auth";
import { appUrl, shopifyConfigured } from "@/lib/env";
import { shopInfo, type ShopInfo } from "@/lib/shopify";

export const dynamic = "force-dynamic";

export default async function ShopifyPage() {
  await requireStaff();
  let info: ShopInfo | null = null;
  let error: string | null = null;
  if (shopifyConfigured) {
    try {
      info = await shopInfo();
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not reach Shopify.";
    }
  }
  const others = info?.enabledPresentmentCurrencies.filter((c) => c !== "USD") ?? [];
  return (
    <>
      <PageTitle
        title="Shopify."
        sub="Payments in currencies other than USD go through Shopify checkout. USD stays on Authorize.Net. Customers never see a Shopify store."
      />
      <div className={`${cardCls} flex flex-col gap-2 text-[14px]`}>
        {!shopifyConfigured && <p>Not connected. Add SHOPIFY_STORE_DOMAIN, SHOPIFY_CLIENT_ID and SHOPIFY_CLIENT_SECRET in Vercel, then redeploy.</p>}
        {error && <p className="text-[#8a1f1f]">Connection error: {error}</p>}
        {info && (
          <>
            <p><strong>Store:</strong> {info.name} ({process.env.SHOPIFY_STORE_DOMAIN})</p>
            <p>
              <strong>Store currency:</strong> {info.currencyCode}
              {info.currencyCode !== "USD" && <span className="text-[#8a1f1f]"> – must be USD, so amounts add up with Authorize.Net. Change it in Shopify › Settings › General.</span>}
            </p>
            <p><strong>Other currencies customers can pay in:</strong> {others.length ? others.join(", ") : "none yet – enable them in Shopify › Settings › Markets"}</p>
            <p className="text-muted">Set a price per currency in Bundles; payment links can use any of these currencies.</p>
          </>
        )}
      </div>
      <ActionForm action={connectShopifyWebhooks} submit="Connect payment webhooks" className={`${cardCls} mt-6`}>
        <p className="text-[14px]">Tells Shopify to report payments and refunds to this site (safe to press again).</p>
        <p className="mt-1 text-[13px] text-muted">{appUrl()}/api/shopify/webhook/</p>
      </ActionForm>
    </>
  );
}
