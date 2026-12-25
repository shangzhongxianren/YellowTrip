-- This credential is separate from the migration owner. No application tables
-- or privileged Supabase roles are granted to the Worker.
\getenv worker_password HYPERDRIVE_DB_PASSWORD
create role yellow_trip_worker login noinherit nocreatedb nocreaterole
  connection limit 15 password :'worker_password';
alter role yellow_trip_worker set statement_timeout = '5s';
grant connect on database postgres to yellow_trip_worker;
grant usage on schema public to yellow_trip_worker;
grant execute on function public.yellow_trip_ready_v1() to yellow_trip_worker;
