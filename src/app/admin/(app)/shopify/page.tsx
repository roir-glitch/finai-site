import { ActionForm } from "@/components/admin/ActionForm";
import { PageTitle, cardCls } from "@/components/admin/ui";
import { checkWixPayments, connectDodo, connectShopifyWebhooks, fulfillShopifyOrders, saveUsdProvider } from "@/lib/admin-actions";
import { requireStaff } from "@/lib/auth";
import { appUrl, dodoConfigured, shopifyConfigured, wixConfigured } from "@/lib/env";
import { dodoMode, dodoStatus } from "@/lib/dodo";
import { getUsdProvider, isAuthnetBlocked, SHOPIFY_PAUSED } from "@/lib/settings";
import { grantedScopes, shopInfo, type ShopInfo } from "@/lib/shopify";
import { wixConnectionCheck } from "@/lib/wix";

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
  const scopes = info ? await grantedScopes().catch(() => null) : null;
  const canFulfil = !!scopes?.includes("write_merchant_managed_fulfillment_orders");
  const others = info?.enabledPresentmentCurrencies.filter((c) => c !== "USD") ?? [];
  const [usdProvider, blocked] = await Promise.all([getUsdProvider(), isAuthnetBlocked()]);
  const dodo = dodoConfigured ? await dodoStatus().catch(() => null) : null;
  let wixError: string | null = null;
  if (wixConfigured) {
    try {
      await wixConnectionCheck();
    } catch (e) {
      wixError = e instanceof Error ? e.message : "Could not reach Wix.";
    }
  }
  return (
    <>
      <PageTitle
        title="Processors."
        sub="USD payments go through the processor chosen below; other currencies go through Shopify checkout. Customers never see a Shopify or Wix store."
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
            <p className="text-muted">Bundle prices convert automatically from USD at today&apos;s European Central Bank rate; a fixed price per currency can be set in Bundles. Payment links can use any of these currencies.</p>
          </>
        )}
      </div>
      <ActionForm action={saveUsdProvider} submit="Save" className={`${cardCls} mt-6`}>
        <p className="text-[14px] font-semibold">USD payments on the site go through</p>
        <div className="mt-2 flex flex-col gap-1.5 text-[14px]">
          <label className="flex items-center gap-2"><input type="radio" name="usd_provider" value="authnet" disabled={blocked} defaultChecked={usdProvider === "authnet"} />Authorize.Net (default)</label>
          <label className="flex items-center gap-2"><input type="radio" name="usd_provider" value="shopify" disabled={SHOPIFY_PAUSED} defaultChecked={usdProvider === "shopify"} />Shopify{SHOPIFY_PAUSED && " (paused: store under review)"}</label>
          <label className="flex items-center gap-2"><input type="radio" name="usd_provider" value="wix" disabled={!wixConfigured} defaultChecked={usdProvider === "wix"} />Wix{!wixConfigured && " (not connected yet)"}</label>
          <label className="flex items-center gap-2"><input type="radio" name="usd_provider" value="dodo" disabled={!dodoConfigured} defaultChecked={usdProvider === "dodo"} />Dodo Payments{!dodoConfigured && " (not connected yet)"}</label>
        </div>
        {blocked && <p className="mt-2 text-[13px] text-[#8a1f1f]">Authorize.Net is blocked (the merchant account was closed on 2026-12-16). Links and partners set to Authorize.Net use the processor chosen here.</p>}
        <p className="mt-2 text-[12px] text-muted">Other currencies always go through Shopify. With Wix or Dodo chosen, the site offers USD only; they convert for customers who pay in another currency. Payment links keep the processor chosen when they were created.</p>
      </ActionForm>
      <ActionForm action={connectDodo} submit="Connect Dodo" className={`${cardCls} mt-6`}>
        <p className="text-[14px] font-semibold">Dodo Payments</p>
        {!dodoConfigured && (
          <p className="mt-1 text-[14px]">Not connected. Create an API key in Dodo (Developer › API Keys), add it in Vercel as DODO_API_KEY, redeploy, then press Connect Dodo.</p>
        )}
        {dodoConfigured && (
          <p className="mt-1 text-[14px]">
            {dodoMode() === "test" ? "Test mode key." : "Live key."}{" "}
            Product: {dodo?.productId ? "ready" : "not created yet"}. Webhook: {dodo?.webhookId && dodo?.hasSecret ? "connected" : "not connected yet"}.
          </p>
        )}
        <p className="mt-1 text-[13px] text-muted">
          Connect Dodo creates, once, the product every sale uses (each checkout sets its own price) and the webhook that reports payments, refunds and disputes to the site. Safe to press again.
        </p>
      </ActionForm>
      <ActionForm action={checkWixPayments} submit="Check Wix payments now" className={`${cardCls} mt-6`}>
        <p className="text-[14px] font-semibold">Wix</p>
        {!wixConfigured && (
          <p className="mt-1 text-[14px]">Not connected. Add WIX_API_KEY (Wix account › API Keys, with eCommerce and Orders permissions) and WIX_SITE_ID in Vercel, then redeploy.</p>
        )}
        {wixConfigured && !wixError && <p className="mt-1 text-[14px]">Connected (site {process.env.WIX_SITE_ID}).</p>}
        {wixError && <p className="mt-1 text-[14px] text-[#8a1f1f]">Connection error: {wixError}</p>}
        <p className="mt-1 text-[13px] text-muted">
          Wix does not report payments to the site by itself, so the site asks Wix: when the customer comes back from the Wix payment page, when Orders opens, and with this button. Paid orders are fulfilled; orders refunded or charged back in Wix are updated. Safe to press again.
        </p>
      </ActionForm>
      <ActionForm action={fulfillShopifyOrders} submit="Mark paid Shopify orders fulfilled" className={`${cardCls} mt-6`}>
        <p className="text-[14px]">
          <strong>App permissions:</strong> {scopes ? scopes.join(", ") : "could not read"}
        </p>
        <p className="mt-1 text-[13px] text-muted">
          {canFulfil
            ? "Paid Shopify orders are marked fulfilled automatically (no email to the customer). This button catches up on older ones; safe to press again."
            : "Fulfillment permission is missing: add read/write_merchant_managed_fulfillment_orders to the app in the Shopify Dev Dashboard."}
        </p>
      </ActionForm>
      <ActionForm action={connectShopifyWebhooks} submit="Connect payment webhooks" className={`${cardCls} mt-6`}>
        <p className="text-[14px]">Tells Shopify to report payments and refunds to this site (safe to press again).</p>
        <p className="mt-1 text-[13px] text-muted">{appUrl()}/api/shopify/webhook/</p>
      </ActionForm>
    </>
  );
}
