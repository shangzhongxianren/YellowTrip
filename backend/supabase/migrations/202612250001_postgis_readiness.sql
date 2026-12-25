create schema if not exists gis;
create extension if not exists postgis with schema gis;

create or replace function public.yellow_trip_ready_v1()
returns boolean
language sql stable security invoker
set search_path = ''
as $$
  select exists (
    select 1 from pg_catalog.pg_extension where extname = 'postgis'
  );
$$;

revoke all on function public.yellow_trip_ready_v1() from public, anon, authenticated;
grant execute on function public.yellow_trip_ready_v1() to anon;
notify pgrst, 'reload schema';
