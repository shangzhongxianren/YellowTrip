create table trip.mine_ad (
 slot boolean primary key default true check(slot),
 enabled boolean not null default false,
 media_url text not null references trip.media(url),
 shop_id text not null references trip.shops(id)
);
grant select,insert,update on trip.mine_ad to yellow_trip_worker;
