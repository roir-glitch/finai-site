-- Payment links can carry the exact courses customer service chose for the customer (Afik, 2026-12-04).
-- Empty = the customer picks the courses on the payment page, as before.
alter table public.payment_links add column if not exists course_ids uuid[];
