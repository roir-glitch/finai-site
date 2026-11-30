-- Marketing: campaigns and unsubscribes. Run once in the SQL editor.
create table if not exists public.marketing_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  body text not null,
  segment jsonb not null default '{}'::jsonb,
  recipients int not null default 0,
  sent_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.unsubscribes (
  email text primary key,
  created_at timestamptz not null default now()
);
alter table public.marketing_campaigns enable row level security;
alter table public.unsubscribes enable row level security;
drop policy if exists campaigns_read on public.marketing_campaigns;
create policy campaigns_read on public.marketing_campaigns for select using (public.is_staff());
drop policy if exists unsubscribes_read on public.unsubscribes;
create policy unsubscribes_read on public.unsubscribes for select using (public.is_staff());
grant select on public.marketing_campaigns, public.unsubscribes to authenticated;
grant all on public.marketing_campaigns, public.unsubscribes to service_role;
