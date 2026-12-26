create table trip.countries(
 id text primary key,name text not null unique,translations jsonb not null default '{}',languages jsonb not null default '[]'
);
create table trip.cities(
 id text primary key,country_id text not null references trip.countries,name text not null,
 translations jsonb not null default '{}',languages jsonb not null default '[]',
 lat double precision not null check(lat between -90 and 90),
 lng double precision not null check(lng between -180 and 180),
 radius_km double precision not null check(radius_km between 1 and 500),
 center gis.geography(Point,4326) generated always as
 (gis.st_setsrid(gis.st_makepoint(lng,lat),4326)::gis.geography) stored,
 unique(country_id,name)
);
create index cities_geo on trip.cities using gist(center);
insert into trip.countries(id,name,translations) values
 ('cn','中国','{"en":"China","ja":"中国"}'),('jp','日本','{"en":"Japan","ja":"日本"}');
insert into trip.cities(id,country_id,name,translations,lat,lng,radius_km) values
 ('shenzhen','cn','深圳','{"en":"Shenzhen","ja":"深圳"}',22.5431,114.0579,65),
 ('guangzhou','cn','广州','{"en":"Guangzhou","ja":"広州"}',23.1291,113.2644,65),
 ('shanghai','cn','上海','{"en":"Shanghai","ja":"上海"}',31.2304,121.4737,65),
 ('tokyo-city','jp','东京','{"en":"Tokyo","ja":"東京"}',35.6762,139.6503,50);
-- Preserve custom regions from the old console. Unknown points must be configured before matching.
insert into trip.countries(id,name) select gen_random_uuid()::text,country from (select distinct country from trip.regions) r
 on conflict(name) do nothing;
alter table trip.cities alter column lat drop not null,alter column lng drop not null,
 add constraint paired_point check ((lat is null)=(lng is null));
insert into trip.cities(id,country_id,name,radius_km)
 select gen_random_uuid()::text,c.id,r.city,30 from (select distinct country,city from trip.regions) r
 join trip.countries c on c.name=r.country on conflict(country_id,name) do nothing;
alter table trip.regions add column city_id text references trip.cities,
 add column translations jsonb not null default '{}',add column languages jsonb not null default '[]';
update trip.regions r set city_id=c.id from trip.cities c join trip.countries n on c.country_id=n.id
 where r.country=n.name and r.city=c.name;
alter table trip.regions alter column city_id set not null;
create index regions_city on trip.regions(city_id);
update trip.regions set translations=v.names::jsonb from (values
 ('sz','{"en":"Nanshan","ja":"南山区"}'),('dp','{"en":"Dapeng","ja":"大鵬新区"}'),
 ('lh','{"en":"Luohu","ja":"羅湖区"}'),('gz','{"en":"Tianhe","ja":"天河区"}'),
 ('sh','{"en":"Huangpu","ja":"黄浦区"}'),('tokyo','{"en":"Shinjuku","ja":"新宿区"}')
) v(code,names) where id=v.code;
grant select,insert,update,delete on trip.countries,trip.cities to yellow_trip_worker;
grant delete on trip.regions to yellow_trip_worker;
