-- Empty item_id denotes a direct shop review. Empty section_id includes products.
alter table trip.item_comments
 add column score smallint check(score between 1 and 5),
 add column images text[] not null default '{}' check(cardinality(images)<=6),
 add column anonymous boolean not null default false;
create index item_comments_shop on trip.item_comments(shop_id,created_at desc,id desc) where section_id='';
create table trip.store_favorites(
 user_id uuid not null references trip.profiles on delete cascade,
 shop_id text not null references trip.shops(id) on delete cascade,
 product_id text not null default '',
 created_at timestamptz not null default now(),
 primary key(user_id,shop_id,product_id)
);
create index store_favorites_recent on trip.store_favorites(user_id,created_at desc);
grant select,insert,delete on trip.store_favorites to yellow_trip_worker;
