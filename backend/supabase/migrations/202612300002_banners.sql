-- A null media URL selects the bundled artwork for the placement.
create table trip.banners (
 placement text primary key check (placement in ('home','mine')),
 enabled boolean not null default false,
 media_url text references trip.media(url),
 shop_id text not null references trip.shops(id)
);
grant select,insert,update on trip.banners to yellow_trip_worker;

insert into trip.banners(placement,enabled,media_url,shop_id)
 select 'mine',enabled,media_url,shop_id from trip.mine_ad;

-- Seed the two demo shops only on the existing dev dataset.
insert into trip.banners(placement,enabled,shop_id)
 select v.placement,true,s.id
 from (values ('home','sea'), ('mine','coffee')) as v(placement,shop_id)
 join trip.shops s on s.id=v.shop_id and s.active
 where exists (select 1 from trip.media where url like 'https://media-dev.mewpupu.com/trip-media/%')
 on conflict(placement) do update set enabled=true,media_url=null,shop_id=excluded.shop_id
 where not trip.banners.enabled;
