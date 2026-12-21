-- Mini courses (Afik, 2026-12-21): short paid introductions ($5–10) to the full courses, sold one
-- at a time. They are rows in courses with kind = 'mini' and a parent full course. Bundles and the
-- bundle picker use full courses only. Mini rows themselves are added with the content.
alter table public.courses
  add column if not exists kind text not null default 'full' check (kind in ('full', 'mini'));
alter table public.courses
  add column if not exists parent_course_id uuid references public.courses(id);
create index if not exists courses_kind_idx on public.courses (kind);
