#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/migrations"
[[ "$SUPABASE_URL" =~ ^https://([a-z0-9]{20})\.supabase\.co$ ]] || exit 1
export PGUSER="postgres.${BASH_REMATCH[1]}"
[[ "$PGHOST" =~ ^aws-[0-9]+-[a-z0-9-]+\.pooler\.supabase\.com$ ]] || exit 1
export PGDATABASE=postgres PGPORT=5432 PGCONNECT_TIMEOUT=15
# https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
export PGSSLMODE=verify-full PGSSLROOTCERT="$PWD/../prod-ca-2021.crt"
: "${PGPASSWORD:?missing database password}"
psql -X -v ON_ERROR_STOP=1 <<'SQL'
create schema if not exists yellow_trip_internal;
revoke all on schema yellow_trip_internal from public, anon, authenticated;
create table if not exists yellow_trip_internal.migrations (
  filename text primary key,
  digest text not null,
  installed_at timestamptz not null default now()
);
SQL
for file in *.sql; do
  [[ "$file" =~ ^[0-9]{12,14}_[a-z0-9_]+\.sql$ ]] || exit 1
  digest=$(sha256sum "$file" | cut -d' ' -f1)
  previous=$(psql -XAt -v ON_ERROR_STOP=1 -c "select digest from yellow_trip_internal.migrations where filename='$file'")
  if [[ -n "$previous" ]]; then
    [[ "$previous" == "$digest" ]] || { echo "::error::Applied migration changed: $file"; exit 1; }
    continue
  fi
  echo "Applying $file"
  psql -X -v ON_ERROR_STOP=1 --single-transaction -f "$file" \
    -c "insert into yellow_trip_internal.migrations(filename,digest) values ('$file','$digest')"
done

# Demo catalog belongs only to Yellow Trip's development project.
if [[ "$SUPABASE_URL" == "https://jxeyowtwowgeoxjmfefd.supabase.co" ]]; then
  psql -X -v ON_ERROR_STOP=1 --single-transaction -f ../dev/coffee.sql
fi
