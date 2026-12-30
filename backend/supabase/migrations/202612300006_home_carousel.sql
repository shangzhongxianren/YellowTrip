alter table trip.banners add column position integer not null default 0
 check(position between 0 and 9 and (placement='home' or position=0));
alter table trip.banners drop constraint banners_pkey, add primary key(placement,position);
grant delete on trip.banners to yellow_trip_worker;

-- Add the second preset only to the unmodified demo carousel.
insert into trip.banners(placement,position,enabled,shop_id)
 select 'home',1,true,s.id from trip.shops s
 where s.id='coffee' and s.active and exists(
 select 1 from trip.banners where placement='home' and enabled and shop_id='sea' and media_url is null
 ) and exists(select 1 from trip.media where url like 'https://media-dev.mewpupu.com/trip-media/%');
