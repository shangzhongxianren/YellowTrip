create table trip.item_comments (
 id uuid primary key default gen_random_uuid(),
 shop_id text not null references trip.shops(id) on delete cascade,
 section_id text not null, -- empty for a product
 item_id text not null,
 user_id uuid not null references trip.profiles(id) on delete cascade,
 content text not null check (length(trim(content)) between 1 and 1000),
 created_at timestamptz not null default now()
);
create index item_comments_page on trip.item_comments(shop_id,section_id,item_id,created_at desc,id desc);
grant select,insert on trip.item_comments to yellow_trip_worker;
