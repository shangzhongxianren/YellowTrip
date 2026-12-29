alter table trip.media drop constraint media_duration_ms_check,
 add constraint media_duration_ms_check check (duration_ms > 0);
alter table trip.video_jobs drop constraint video_jobs_chunks_check,
 add constraint video_jobs_chunks_check check(chunks between 1 and 256);
create table trip.video_uploads (
 id uuid primary key,
 owner_id uuid not null,
 total integer not null check(total between 2 and 256),
 secrets text not null default '[]',
 expires_at timestamptz not null default now()+interval '24 hours'
);
create index video_upload_expiry on trip.video_uploads(expires_at);
revoke all on trip.video_uploads from public,anon,authenticated;
grant select,insert,update,delete on trip.video_uploads to yellow_trip_worker;
