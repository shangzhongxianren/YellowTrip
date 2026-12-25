create schema trip;
revoke all on schema trip from public, anon, authenticated;
grant usage on schema trip to yellow_trip_worker;

create table trip.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check(char_length(trim(nickname)) between 1 and 20),
  avatar integer check(avatar between 0 and 8),
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);
create table trip.admins (
  user_id uuid primary key references trip.profiles(id) on delete cascade,
  enabled boolean not null default true
);
create table trip.email_challenges (
  id uuid primary key,
  address text unique not null,
  attempts integer not null default 0,
  created_at timestamptz not null default now()
);
create table trip.send_limits (
  source text primary key,
  starts timestamptz not null default now(),
  sends integer not null default 1
);
create table trip.tickets (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null,
  expires_at timestamptz not null default now()+interval '10 minutes'
);
grant select on trip.profiles, trip.admins to yellow_trip_worker;
grant insert (id,nickname,avatar) on trip.profiles to yellow_trip_worker;
grant select, insert, update, delete on trip.email_challenges, trip.send_limits, trip.tickets to yellow_trip_worker;

\getenv admin_email BOOTSTRAP_ADMIN_EMAIL
create table trip.admin_invites(email text primary key);
insert into trip.admin_invites values(lower(:'admin_email'));
create function trip.claim_invite(subject uuid) returns void language plpgsql
security definer set search_path = '' as $$
begin
  delete from trip.admin_invites where email = (
    select lower(email) from auth.users where id=subject and email_confirmed_at is not null
  );
  if found then
    insert into trip.profiles(id,nickname) values(subject,'管理员') on conflict do nothing;
    insert into trip.admins(user_id) values(subject) on conflict do nothing;
  end if;
end;
$$;
revoke all on function trip.claim_invite(uuid) from public, anon, authenticated;
grant execute on function trip.claim_invite(uuid) to yellow_trip_worker;
