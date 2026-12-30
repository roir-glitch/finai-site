-- Wix and Dodo Payments as payment processors (Afik, 2026-12-29 / 2026-12-30): same setup as Shopify
-- and Authorize.Net — one switch for the whole site, and a choice per payment link and per partner.
-- Both charge the USD price set by our server; they convert for customers who pay in another currency.

-- Allow 'wix' and 'dodo' wherever a processor is stored.
alter table public.orders drop constraint if exists orders_provider_check;
alter table public.orders add constraint orders_provider_check check (provider in ('authnet','shopify','wix','dodo'));

alter table public.payment_links drop constraint if exists payment_links_provider_check;
alter table public.payment_links add constraint payment_links_provider_check check (provider in ('authnet','shopify','wix','dodo'));

alter table public.affiliates drop constraint if exists affiliates_provider_check;
alter table public.affiliates add constraint affiliates_provider_check check (provider in ('authnet','shopify','wix','dodo'));

-- The hosted checkout created for an order (Wix cart ID / Dodo checkout session ID),
-- so its payment can be found again.
alter table public.orders add column if not exists provider_checkout_id text;
create index if not exists orders_provider_checkout_idx on public.orders (provider, provider_checkout_id);
