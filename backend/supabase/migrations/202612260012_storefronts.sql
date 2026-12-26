alter table trip.shop_staff add column manages boolean not null default false;
create unique index one_store_per_login on trip.shop_staff(user_id) where manages;
create view trip.merchant_access as
 select m.user_id,m.shop_id from trip.shop_staff m join trip.app_users u on m.user_id=u.id and u.enabled where m.manages;
grant insert,update(manages) on trip.shop_staff to yellow_trip_worker;
grant select on trip.merchant_access to yellow_trip_worker;
alter table trip.media drop constraint media_operator_fkey,
 add foreign key(operator) references trip.profiles(id),
 add column shop_id text references trip.shops(id);
alter table trip.profiles add column avatar_url text references trip.media(url);
grant update(nickname,avatar_url) on trip.profiles to yellow_trip_worker;
-- Preserve the provenance of older posts, including the legacy editorial account.
alter table trip.placements add column official boolean not null default false;
insert into trip.placements(post_id,official) select id,true from trip.articles
on conflict(post_id) do update set official=true;
create table trip.editorial_followers(user_id uuid primary key references trip.profiles(id) on delete cascade);
grant select,insert,delete on trip.editorial_followers to yellow_trip_worker;
create table trip.storefronts(
 shop_id text primary key references trip.shops(id) on delete cascade,
 revision integer not null check(revision>0), design jsonb not null check(jsonb_typeof(design)='object'),
 updated_at timestamptz not null default now()
);
grant select,insert,update on trip.storefronts to yellow_trip_worker;
create index articles_author_time on trip.articles(author_id,published_at desc);
create index articles_shop_time on trip.articles(shop_id,published_at desc);
create index comments_user_time on trip.comments(user_id,created_at desc);
create index followers_by_author on trip.follows(author_id);
