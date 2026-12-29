#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
# Use a clean database: the image's default database already has PostGIS in public.
export POSTGRES_PASSWORD="$(openssl rand -hex 20)"
export HYPERDRIVE_DB_PASSWORD="$(openssl rand -hex 20)"
export BOOTSTRAP_ADMIN_EMAIL=admin@example.org
# psql only uses this identifier to exercise the dev-only preview seed.
export SUPABASE_URL=https://jxeyowtwowgeoxjmfefd.supabase.co
container=$(docker run --rm -d -e POSTGRES_PASSWORD -p 127.0.0.1::5432 postgis/postgis:16-3.5)
trap 'docker stop "$container" >/dev/null' EXIT
for i in {1..60}; do
  if docker exec "$container" pg_isready -h 127.0.0.1 -U postgres -q; then break; fi
  sleep 1
done
docker exec "$container" createdb -U postgres -T template0 triptest
psql_test() {
  docker exec -i -e HYPERDRIVE_DB_PASSWORD -e BOOTSTRAP_ADMIN_EMAIL -e SUPABASE_URL "$container" \
    psql -Xq -U postgres -d triptest -v ON_ERROR_STOP=1
}
psql_test <<'SQL'
create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create table auth.sessions(id uuid primary key,user_id uuid,not_after timestamptz);
create function auth.uid() returns uuid language sql as 'select null::uuid';
create schema storage;
create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(bucket_id text);
insert into auth.users values
 ('10000000-0000-4000-8000-000000000001','admin@example.org',now()),
 ('10000000-0000-4000-8000-000000000002','reader@example.org',now());
alter table auth.users add column raw_app_meta_data jsonb;
alter table auth.users add column banned_until timestamptz;
insert into auth.sessions(id,user_id) select id,id from auth.users;
SQL
for file in migrations/*.sql; do psql_test < "$file"; done
export TRIP_TEST_PORT=$(docker port "$container" 5432/tcp | cut -d: -f2)
if [[ "${TRIP_BENCHMARK:-}" == 1 ]]; then
  node --experimental-strip-types benchmark-feed.mjs
  exit 0
fi
if ! node --experimental-strip-types --test integration.test.mjs; then
  docker logs "$container" 2>&1 | grep 'ERROR:' | tail -10 || true
  exit 1
fi
