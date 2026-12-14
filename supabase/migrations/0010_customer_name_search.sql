-- Customer name on orders (from the payment page: Authorize.Net billing name / Shopify billing name),
-- and a digits-only copy of the phone so Back office search finds "+1 434-996-0679" by "4349960679".
alter table public.orders add column if not exists customer_name text;
alter table public.orders add column if not exists customer_phone_digits text
  generated always as (regexp_replace(coalesce(customer_phone, ''), '\D', '', 'g')) stored;
