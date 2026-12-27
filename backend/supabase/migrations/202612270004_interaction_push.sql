alter table trip.messages
 add column kind text check (kind in ('post_like','post_comment','comment_like','comment_reply')),
 add column post_id text,
 add column comment_id uuid;

create table trip.push_devices(
 id uuid primary key default gen_random_uuid(),
 token text unique not null,
 owner_id uuid not null references trip.profiles on delete cascade,
 session_hash text not null,
 expires_at timestamptz not null
);
create index push_owner on trip.push_devices(owner_id);
create index push_session on trip.push_devices(session_hash);
create table trip.push_jobs(
 message_id uuid references trip.messages on delete cascade,
 device_id uuid references trip.push_devices on delete cascade,
 due_at timestamptz not null default now(),
 attempts int not null default 0,
 primary key(message_id,device_id)
);
create index push_due on trip.push_jobs(due_at);
create index push_device_jobs on trip.push_jobs(device_id);
grant select, insert, update, delete on trip.push_devices,trip.push_jobs to yellow_trip_worker;
