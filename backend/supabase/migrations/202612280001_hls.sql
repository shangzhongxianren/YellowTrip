create table trip.video_jobs (
 id uuid primary key,
 url text unique not null references trip.media(url),
 source_key text,
 chunks int not null check(chunks between 1 and 13),
 watermark text not null check(char_length(watermark)<=32),
 status text not null default 'queued' check(status in ('queued','processing','failed','ready')),
 attempts int not null default 0,
 next_attempt timestamptz not null default now(),
 renditions jsonb,
 ticket_secret text not null,
 created_at timestamptz not null default now()
);
create index video_pending on trip.video_jobs(next_attempt) where status in ('queued','processing');
create table trip.midroll (
 slot boolean primary key default true check(slot),
 enabled boolean not null,
 seconds int not null check(seconds between 2 and 600),
 urls text[] not null check(cardinality(urls)<=30)
);
revoke all on trip.video_jobs,trip.midroll from public,anon,authenticated;
grant select,insert,update on trip.video_jobs,trip.midroll to yellow_trip_worker;
