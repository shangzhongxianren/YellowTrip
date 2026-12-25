insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('trip-media','trip-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4']);
create function public.trip_can_upload() returns boolean language sql stable
security definer set search_path='' as $$
 select exists(select 1 from trip.admins a join trip.profiles p on p.id=a.user_id where a.user_id=auth.uid() and a.enabled and p.enabled)
$$;
revoke all on function public.trip_can_upload() from public,anon;
grant execute on function public.trip_can_upload() to authenticated;
create policy trip_upload on storage.objects for insert to authenticated
with check(bucket_id='trip-media' and (select public.trip_can_upload()));
create table trip.media(
 url text primary key, duration_ms integer check(duration_ms between 1 and 900000), operator uuid not null references trip.admins,
 created_at timestamptz not null default now()
);
grant insert,select on trip.media to yellow_trip_worker;
