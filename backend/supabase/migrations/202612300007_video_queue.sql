-- A per-part reservation keeps storage writes off the shared upload row lock.
create table trip.video_parts (
 upload_id uuid not null references trip.video_uploads(id) on delete cascade,
 part_no integer not null check(part_no between 0 and 2559),
 secret text not null,
 primary key(upload_id, part_no)
);
revoke all on trip.video_parts from public,anon,authenticated;
grant select,insert on trip.video_parts to yellow_trip_worker;
insert into trip.video_parts
 select u.id,k.n-1,k.secret from trip.video_uploads u,
 lateral jsonb_array_elements_text(u.secrets::jsonb) with ordinality k(secret,n);
alter table trip.video_uploads alter column expires_at set default now()+interval '7 days';

alter table trip.articles add column publish_pending boolean not null default false;
create index waiting_for_video on trip.articles(id) where publish_pending;
-- Lock in stable order before testing siblings, including concurrent completions.
create function trip.finish_video_publication() returns trigger language plpgsql
set search_path = pg_catalog, trip as $$
declare target text;
begin
 for target in select id from trip.articles where publish_pending and
   blocks @> jsonb_build_array(jsonb_build_object('type','video','value',new.url))
   order by id for update
 loop
   update trip.articles a set published_at=now(),updated_at=now(),publish_pending=false
   where a.id=target and a.publish_pending and not exists (
    select 1 from jsonb_array_elements(a.blocks) b
    where b->>'type'='video' and b->>'value' like '%.m3u8'
    and not exists(select 1 from trip.video_jobs j where j.url=b->>'value' and j.status='ready')
   );
 end loop;
 return new;
end $$;
create trigger video_publication after update of status on trip.video_jobs
 for each row when (new.status='ready' and old.status is distinct from new.status)
 execute function trip.finish_video_publication();
