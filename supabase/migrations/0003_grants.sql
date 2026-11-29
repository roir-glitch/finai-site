-- Explicit grants: newer Supabase projects do not grant Data API access to tables created in the SQL editor. RLS still decides which rows each role sees.
grant usage on schema public to anon, authenticated, service_role;
grant select on all tables in schema public to anon, authenticated;
grant insert, update on public.lesson_progress to authenticated;
grant update (full_name, phone, country, address_line1, address_line2, city, state, postal_code) on public.profiles to authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
revoke execute on function public.affiliate_orders(timestamptz, timestamptz), public.affiliate_revenue(timestamptz, timestamptz) from anon;
