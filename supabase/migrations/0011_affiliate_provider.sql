-- Processor per partner (Afik, 2026-12-16): links a partner creates go through this processor.
-- Links that already exist keep the processor they were created with.
alter table public.affiliates
  add column if not exists provider text not null default 'authnet' check (provider in ('authnet','shopify'));
