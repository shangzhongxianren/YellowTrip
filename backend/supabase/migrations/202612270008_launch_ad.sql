create table trip.launch_ad (
 slot boolean primary key default true check(slot),
 enabled boolean not null default false,
 media_url text not null references trip.media(url),
 shop_id text not null references trip.shops(id),
 seconds integer not null check(seconds between 1 and 15)
);
grant select,insert,update on trip.launch_ad to yellow_trip_worker;
