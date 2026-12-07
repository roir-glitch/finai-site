-- Choose the processor for USD (Afik, 2026-12-07): per payment link, and one switch for the whole site.
-- Other currencies always go through Shopify; USD defaults to Authorize.Net.

alter table public.payment_links
  add column if not exists provider text not null default 'authnet' check (provider in ('authnet','shopify'));

-- Small key/value settings, read and written only by the server (RLS on, no policies = no browser access).
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
grant all on public.site_settings to service_role;
insert into public.site_settings (key, value) values ('usd_provider', '"authnet"') on conflict (key) do nothing;
