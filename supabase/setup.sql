-- ONE-TIME SETUP: paste this whole file into Supabase → SQL Editor → Run. (= migrations 0001 + 0002)

-- FINAI site – schema, roles and row-level security (docs/SPEC.md §9).
-- Deny by default: every table has RLS on; only the policies below open access.
-- Admin/staff WRITES go through server actions that use the service-role key after
-- checking the caller's role + 2FA, so client keys never write privileged data.

create extension if not exists pgcrypto;

-- ───────────────────────── Catalog ─────────────────────────

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  tint text not null default '#f5f5f7',
  ink text not null default '#1d1d1f',
  sort int not null default 0,
  created_at timestamptz not null default now()
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category_id uuid not null references public.categories(id),
  level text not null check (level in ('Beginner','Intermediate','Advanced')),
  pages int not null default 0 check (pages >= 0),
  price_cents int not null check (price_cents >= 0),
  regular_price_cents int not null check (regular_price_cents >= 0),
  sale_label text,
  description text not null default '',
  file_path text,                      -- object path in the private 'course-files' bucket
  active boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bundles (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  course_count int not null check (course_count > 0),
  price_cents int not null check (price_cents >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bundles: the customer picks exactly course_count courses at checkout (owner decision 2026-11-29).

-- Lessons: 50 per course, each a ~4-minute video with an end-of-lesson quiz.
create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  number int not null check (number between 1 and 200),
  module_number int not null,
  module_title text not null,
  title text not null,
  estimated_minutes int not null default 4,
  objectives jsonb not null default '[]'::jsonb,
  script text not null,
  slides jsonb not null default '[]'::jsonb,
  quiz jsonb not null default '[]'::jsonb,       -- [{question, options[4], answer_index, explanation}]
  video_path text,                               -- added when videos are produced
  status text not null default 'published' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, number)
);

-- ───────────────────────── People ─────────────────────────

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'customer' check (role in ('customer','affiliate','support','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  full_name text,
  phone text,
  country text,
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  postal_code text,
  marketing_consent boolean not null default false,
  consent_at timestamptz,
  consent_source text,
  permissions jsonb not null default '{}'::jsonb,   -- per-user staff permissions
  created_at timestamptz not null default now()
);
create index profiles_email_idx on public.profiles (lower(email));

-- New auth user → profile row (role defaults to customer; staff/affiliates are set by admins).
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email) values (new.id, coalesce(new.email, ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create table public.affiliates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  name text not null,
  status text not null default 'active' check (status in ('active','suspended')),
  allowed_bundle_ids uuid[] not null default '{}',
  allowed_course_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

-- ───────────────────────── Sales ─────────────────────────

create table public.payment_links (
  id uuid primary key default gen_random_uuid(),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  affiliate_id uuid references public.affiliates(id) on delete set null,
  created_by uuid not null references public.profiles(id),
  bundle_id uuid references public.bundles(id),
  course_id uuid references public.courses(id),
  amount_cents int not null check (amount_cents > 0),
  expires_at timestamptz,
  status text not null default 'active' check (status in ('active','disabled')),
  created_at timestamptz not null default now(),
  check ((bundle_id is null) <> (course_id is null))
);
create index payment_links_affiliate_idx on public.payment_links (affiliate_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default upper(encode(gen_random_bytes(8), 'hex')),  -- sent to Authorize.Net as invoiceNumber/refId (≤20 chars)
  customer_id uuid references public.profiles(id) on delete set null,
  customer_email text not null,
  customer_phone text,
  source text not null check (source in ('site','payment_link','payment_links_system','manual')),
  affiliate_id uuid references public.affiliates(id) on delete set null,
  link_id uuid references public.payment_links(id) on delete set null,
  bundle_id uuid references public.bundles(id),
  course_id uuid references public.courses(id),
  course_ids uuid[] not null default '{}',       -- courses the customer picked (bundle) or the single course
  amount_cents int not null check (amount_cents >= 0),
  status text not null default 'pending'
    check (status in ('pending','approved','declined','refunded','chargeback')),
  authnet_transaction_id text unique,
  card_last4 text check (card_last4 ~ '^[0-9]{4}$'),
  card_brand text,
  customer_ip text,
  terms_accepted_at timestamptz,
  marketing_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders (customer_id);
create index orders_affiliate_idx on public.orders (affiliate_id, created_at desc);
create index orders_created_idx on public.orders (created_at desc);

create table public.entitlements (
  customer_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  granted_by uuid references public.profiles(id),
  note text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (customer_id, course_id)
);

create table public.lesson_progress (
  customer_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  quiz_score int,                                 -- correct answers out of the lesson's quiz
  completed_at timestamptz not null default now(),
  primary key (customer_id, lesson_id)
);

create sequence public.invoice_number_seq start 1001;
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  number bigint not null unique default nextval('public.invoice_number_seq'),
  pdf_path text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

-- ───────────────────────── Logs ─────────────────────────

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text,
  target_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

create table public.email_log (
  id bigint generated always as identity primary key,
  to_email text not null,
  template text not null,
  subject text not null,
  body text not null,
  transport text not null default 'mock',
  status text not null default 'logged',
  created_at timestamptz not null default now()
);
create index email_log_created_idx on public.email_log (created_at desc);

-- ───────────────────────── Role helpers ─────────────────────────
-- Staff access also requires 2FA (aal2) on the session.

create function public.current_role_name() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and status = 'active'
$$;

create function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() in ('support','admin'), false)
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(public.current_role_name() = 'admin', false)
     and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
$$;

create function public.my_affiliate_id() returns uuid
language sql stable security definer set search_path = public as $$
  select a.id from public.affiliates a
  join public.profiles p on p.id = a.user_id
  where a.user_id = auth.uid() and a.status = 'active' and p.status = 'active' and p.role = 'affiliate'
$$;

-- Affiliates see only their own orders and only these six fields (SPEC §6).
create function public.affiliate_orders(p_from timestamptz default null, p_to timestamptz default null)
returns table (created_at timestamptz, amount_cents int, status text, card_last4 text,
               customer_email text, customer_phone text)
language sql stable security definer set search_path = public as $$
  select o.created_at, o.amount_cents, o.status, o.card_last4, o.customer_email, o.customer_phone
  from public.orders o
  where public.my_affiliate_id() is not null
    and o.affiliate_id = public.my_affiliate_id()
    and (p_from is null or o.created_at >= p_from)
    and (p_to is null or o.created_at < p_to)
  order by o.created_at desc
  limit 500
$$;

create function public.affiliate_revenue(p_from timestamptz default null, p_to timestamptz default null)
returns table (approved_count int, revenue_cents bigint)
language sql stable security definer set search_path = public as $$
  select count(*)::int, coalesce(sum(o.amount_cents), 0)::bigint
  from public.orders o
  where public.my_affiliate_id() is not null
    and o.affiliate_id = public.my_affiliate_id()
    and o.status = 'approved'
    and (p_from is null or o.created_at >= p_from)
    and (p_to is null or o.created_at < p_to)
$$;

revoke all on function public.affiliate_orders(timestamptz, timestamptz) from public, anon;
revoke all on function public.affiliate_revenue(timestamptz, timestamptz) from public, anon;
grant execute on function public.affiliate_orders(timestamptz, timestamptz) to authenticated;
grant execute on function public.affiliate_revenue(timestamptz, timestamptz) to authenticated;

-- ───────────────────────── Row-level security ─────────────────────────

alter table public.categories     enable row level security;
alter table public.courses        enable row level security;
alter table public.bundles        enable row level security;
alter table public.lessons        enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.profiles       enable row level security;
alter table public.affiliates     enable row level security;
alter table public.payment_links  enable row level security;
alter table public.orders         enable row level security;
alter table public.entitlements   enable row level security;
alter table public.invoices       enable row level security;
alter table public.audit_log      enable row level security;
alter table public.email_log      enable row level security;

-- Catalog: everyone reads active items; staff reads everything. No client writes.
create policy catalog_read on public.categories for select using (true);
create policy courses_read on public.courses for select using (active or public.is_staff());
create policy bundles_read on public.bundles for select using (active or public.is_staff());
-- Lessons are the paid product: only customers with an active entitlement, or staff.
create policy lessons_read on public.lessons for select using (
  public.is_staff() or exists (
    select 1 from public.entitlements e
    where e.course_id = lessons.course_id and e.customer_id = auth.uid() and e.revoked_at is null));
-- Progress: own rows only (customers write their own progress after a quiz).
create policy progress_read on public.lesson_progress for select
  using (customer_id = auth.uid() or public.is_staff());
create policy progress_write on public.lesson_progress for insert
  with check (customer_id = auth.uid() and exists (
    select 1 from public.lessons l join public.entitlements e on e.course_id = l.course_id
    where l.id = lesson_id and e.customer_id = auth.uid() and e.revoked_at is null));
create policy progress_update on public.lesson_progress for update
  using (customer_id = auth.uid()) with check (customer_id = auth.uid());

-- Profiles: own row, or staff.
create policy profiles_read on public.profiles for select using (id = auth.uid() or public.is_staff());
-- Customers may edit their own contact details only (column grants below).
create policy profiles_update_own on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (full_name, phone, country, address_line1, address_line2, city, state, postal_code)
  on public.profiles to authenticated;

-- Affiliates: own row, or staff.
create policy affiliates_read on public.affiliates for select
  using (user_id = auth.uid() or public.is_staff());

-- Payment links: the affiliate who owns them, or staff.
create policy links_read on public.payment_links for select
  using (affiliate_id = public.my_affiliate_id() or public.is_staff());

-- Orders: the customer's own, or staff. Affiliates use affiliate_orders() instead.
create policy orders_read on public.orders for select
  using (customer_id = auth.uid() or public.is_staff());

-- Entitlements and invoices: own, or staff.
create policy entitlements_read on public.entitlements for select
  using (customer_id = auth.uid() or public.is_staff());
create policy invoices_read on public.invoices for select
  using (public.is_staff() or exists (
    select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

-- Logs: staff only.
create policy audit_read on public.audit_log for select using (public.is_staff());
create policy email_log_read on public.email_log for select using (public.is_staff());

-- ───────────────────────── Storage ─────────────────────────
-- Private bucket for course files (lesson videos later). No public access; downloads use short-lived signed URLs
-- created on the server after an entitlement check.
insert into storage.buckets (id, name, public) values ('course-files', 'course-files', false)
on conflict (id) do nothing;
-- Seed data generated from src/content by scripts/gen-seed.ts. Do not edit by hand.
-- Bundle contents are intentionally EMPTY (docs/OPEN-ITEMS.md #1): set them in the back office.

insert into public.categories (slug, name, tint, ink, sort) values ('ai-creativity', 'AI Creativity', '#fdeef6', '#8a1f5c', 0) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('ai-ethics', 'AI Ethics', '#eef0f7', '#2f3a6b', 1) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('ai-for-business', 'AI for Business', '#eef4e8', '#2f5a1b', 2) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('ai-fundamentals', 'AI Fundamentals', '#f4ecfb', '#5b2a86', 3) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('automation', 'Automation', '#e8f1fd', '#0b4a8f', 4) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('data-science', 'Data Science', '#e6f4f4', '#0f5257', 5) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('machine-learning', 'Machine Learning', '#fbefe9', '#8a2f12', 6) on conflict (slug) do nothing;
insert into public.categories (slug, name, tint, ink, sort) values ('prompt-engineering', 'Prompt Engineering', '#fdf1e6', '#8a4a0f', 7) on conflict (slug) do nothing;

insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-automation-playbook', 'AI Automation Playbook', id, 'Beginner', 165, 1599, 2299, 'Sale 30%', 'Automate repetitive tasks and build intelligent workflows using no-code and low-code AI platforms.', 0 from public.categories where slug = 'automation' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-for-business-strategy', 'AI for Business Strategy', id, 'Intermediate', 200, 2499, 3599, 'Sale 31%', 'Transform your business operations with practical AI integration frameworks and case studies.', 1 from public.categories where slug = 'ai-for-business' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-for-healthcare-innovation', 'AI for Healthcare Innovation', id, 'Intermediate', 195, 1999, 2899, 'Sale 31%', 'Explore how AI is transforming diagnostics, drug discovery, patient care, and medical imaging.', 2 from public.categories where slug = 'ai-fundamentals' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-fundamentals-the-complete-guide', 'AI Fundamentals: The Complete Guide', id, 'Beginner', 180, 1499, 2199, 'Sale 32%', 'Master the foundational concepts of artificial intelligence — from neural networks to natural language processing.', 3 from public.categories where slug = 'ai-fundamentals' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-product-management', 'AI Product Management', id, 'Intermediate', 190, 2199, 3199, 'Sale 31%', 'Lead AI-powered product development with frameworks for scoping, building, and shipping ML features.', 4 from public.categories where slug = 'ai-for-business' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'ai-powered-marketing', 'AI-Powered Marketing', id, 'Beginner', 185, 1799, 2599, 'Sale 31%', 'Leverage AI for content creation, audience targeting, personalization, and campaign optimization.', 5 from public.categories where slug = 'ai-for-business' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'computer-vision-handbook', 'Computer Vision Handbook', id, 'Advanced', 260, 2599, 3699, 'Sale 30%', 'From image classification to object detection — master the field of computer vision with practical projects.', 6 from public.categories where slug = 'machine-learning' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'creative-ai-art-music-design', 'Creative AI: Art, Music & Design', id, 'Beginner', 175, 1699, 2499, 'Sale 32%', 'Unlock AI-powered creative workflows for visual art, music composition, and graphic design.', 7 from public.categories where slug = 'ai-creativity' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'data-science-with-python-ai', 'Data Science with Python & AI', id, 'Intermediate', 280, 2299, 3299, 'Sale 30%', 'Build powerful data pipelines and predictive models using Python, pandas, and modern AI tools.', 8 from public.categories where slug = 'data-science' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'deep-learning-architecture-2', 'Deep Learning Architecture', id, 'Advanced', 320, 2799, 3999, 'Sale 30%', 'Dive deep into CNNs, RNNs, transformers, and the mathematics behind modern deep learning systems.', 9 from public.categories where slug = 'machine-learning' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'generative-ai-from-gpt-to-diffusion', 'Generative AI: From GPT to Diffusion', id, 'Intermediate', 210, 1899, 2699, 'Sale 30%', 'Understand the technology behind ChatGPT, DALL-E, Midjourney, and the generative AI revolution.', 10 from public.categories where slug = 'ai-fundamentals' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'machine-learning-decoded', 'Machine Learning Decoded', id, 'Intermediate', 240, 1999, 2899, 'Sale 31%', 'A hands-on guide to understanding and implementing machine learning algorithms in real-world scenarios.', 11 from public.categories where slug = 'machine-learning' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'natural-language-processing', 'Natural Language Processing', id, 'Advanced', 245, 2399, 3399, 'Sale 29%', 'Build text analysis pipelines, chatbots, and language understanding systems from scratch.', 12 from public.categories where slug = 'data-science' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'prompt-engineering-mastery', 'Prompt Engineering Mastery', id, 'Beginner', 150, 1299, 1899, 'Sale 32%', 'The definitive guide to crafting prompts that unlock the full potential of large language models.', 13 from public.categories where slug = 'prompt-engineering' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'robotics-ai-integration', 'Robotics & AI Integration', id, 'Advanced', 270, 2699, 3899, 'Sale 32%', 'Connect artificial intelligence with physical systems — from autonomous vehicles to smart manufacturing.', 14 from public.categories where slug = 'automation' on conflict (slug) do nothing;
insert into public.courses (slug, title, category_id, level, pages, price_cents, regular_price_cents, sale_label, description, sort) select 'the-ethics-of-artificial-intelligence', 'The Ethics of Artificial Intelligence', id, 'Beginner', 160, 1199, 1699, 'Sale 29%', 'Navigate the complex moral landscape of AI development, bias, privacy, and responsible innovation.', 15 from public.categories where slug = 'ai-ethics' on conflict (slug) do nothing;

insert into public.bundles (code, name, course_count, price_cents) values ('B3', 'Bundle – 3 courses', 3, 25000) on conflict (code) do nothing;
insert into public.bundles (code, name, course_count, price_cents) values ('B5', 'Bundle – 5 courses', 5, 40000) on conflict (code) do nothing;
insert into public.bundles (code, name, course_count, price_cents) values ('B7', 'Bundle – 7 courses', 7, 100000) on conflict (code) do nothing;
insert into public.bundles (code, name, course_count, price_cents) values ('B15', 'Bundle – 15 courses', 15, 150000) on conflict (code) do nothing;
