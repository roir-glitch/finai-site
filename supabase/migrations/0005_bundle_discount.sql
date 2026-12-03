-- Bundle "was" price and discount % shown on /pricing, editable in Back office › Bundles (Afik, 2026-12-03).
-- Both optional: empty = not shown. Starting values are the ones on the live site today.

alter table public.bundles
  add column if not exists regular_price_cents int check (regular_price_cents is null or regular_price_cents > 0),
  add column if not exists discount_percent int check (discount_percent is null or (discount_percent between 1 and 99));

update public.bundles set regular_price_cents = 30000, discount_percent = 20 where code = 'B3' and regular_price_cents is null;
update public.bundles set regular_price_cents = 48000, discount_percent = 20 where code = 'B5' and regular_price_cents is null;
update public.bundles set regular_price_cents = 120000, discount_percent = 20 where code = 'B7' and regular_price_cents is null;
