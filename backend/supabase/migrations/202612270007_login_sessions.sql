create table trip.login_sessions (
 token_hash text primary key,
 user_id uuid not null references trip.profiles(id) on delete cascade,
 auth_session uuid not null,
 client text not null check(client in ('app','admin')),
 expires_at timestamptz not null
);
create index login_expiry on trip.login_sessions(expires_at);
create index login_user on trip.login_sessions(user_id);
grant select, insert, delete, update(expires_at) on trip.login_sessions to yellow_trip_worker;

-- Do not grant the Worker direct access to auth tables.
create view trip.active_logins as
 select l.token_hash,l.user_id,l.client,l.expires_at
 from trip.login_sessions l
 join auth.sessions s on s.id=l.auth_session and s.user_id=l.user_id
 join auth.users u on u.id=l.user_id
 where l.expires_at>now() and u.email_confirmed_at is not null
 and (u.banned_until is null or u.banned_until<=now())
 and (s.not_after is null or s.not_after>now());
grant select on trip.active_logins to yellow_trip_worker;
