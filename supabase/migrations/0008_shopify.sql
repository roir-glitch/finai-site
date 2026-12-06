-- Parallel Shopify payment flow for currencies other than USD (Afik, 2026-12-06).
-- Authorize.Net (USD) is unchanged: every existing row keeps provider 'authnet' and currency 'USD'.

-- Orders: which provider took the payment, and in which currency the customer paid.
-- amount_cents stays in USD (Shopify's shop currency after payment) so reports keep adding up.
alter table public.orders
  add column if not exists provider text not null default 'authnet' check (provider in ('authnet','shopify')),
  add column if not exists currency text not null default 'USD',
  add column if not exists currency_amount_cents int check (currency_amount_cents is null or currency_amount_cents > 0),
  add column if not exists provider_order_id text;
create index if not exists orders_provider_order_idx on public.orders (provider, provider_order_id);

-- Bundles: price per extra currency, cents, e.g. {"EUR": 23000}. Empty = only USD.
alter table public.bundles add column if not exists prices jsonb not null default '{}'::jsonb;

-- Payment links: the currency of amount_cents. USD = Authorize.Net, any other = Shopify.
alter table public.payment_links add column if not exists currency text not null default 'USD';
