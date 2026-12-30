create table trip.service_tabs (
 category text primary key check (length(trim(category)) between 1 and 80),
 tabs jsonb not null check (jsonb_typeof(tabs)='array' and jsonb_array_length(tabs)<=30)
);
grant select,insert,update,delete on trip.service_tabs to yellow_trip_worker;

insert into trip.service_tabs(category,tabs) values ('按摩足疗','[
 {"title":"休闲足浴","source":"休闲足浴","icon":"foot"},
 {"title":"推拿养生","source":"推拿养生","icon":"hands"},
 {"title":"按摩 SPA","source":"按摩 SPA","icon":"flower"},
 {"title":"肩颈放松","source":"肩颈放松","icon":"leaf"},
 {"title":"头部护理","source":"头部护理","icon":"sun"}
]'::jsonb);
