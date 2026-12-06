-- Orders keep the bank's reason when a payment is declined, shown in Back office › Orders (Afik, 2026-12-06).
alter table public.orders add column if not exists decline_reason text;
