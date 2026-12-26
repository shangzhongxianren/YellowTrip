create table trip.channels (
 id text primary key check (id not in ('city','nearby','following')),
 title text not null unique,
 position integer not null check(position between 0 and 999)
);
create table trip.shortcuts (
 id text primary key, title text not null unique,
 page integer not null check(page between 1 and 20),
 position integer not null check(position between 1 and 15),
 icon_key text not null, icon_url text references trip.media(url),
 category text, channel_id text references trip.channels(id),
 unique(page,position),check(category is null or channel_id is null)
);
create table trip.placements (
 post_id text primary key references trip.articles(id) on delete cascade,
 channel_id text references trip.channels(id),
 category_id text references trip.shortcuts(id),
 recommended boolean not null default true,
 author_rating numeric(3,2) check(author_rating between 1 and 5),
 check(recommended or channel_id is not null)
);
create index placement_channel on trip.placements(channel_id);
create index placement_category on trip.placements(category_id);
insert into trip.channels(id,title,position)
 select 'section-'||row_number() over(order by category),category,row_number() over(order by category)
 from (select distinct category from trip.shops where active order by category limit 300) s;
insert into trip.shortcuts(id,title,page,position,icon_key,category)
 select 'category-'||position,title,(position-1)/15+1,(position-1)%15+1,
 case title when '住宿' then 'hotel' when '咖啡' then 'cafe' when '餐饮' then 'food' when '展览' then 'gallery' else 'trips' end,title from trip.channels;
insert into trip.placements(post_id,channel_id)
 select a.id,c.id from trip.articles a join trip.shops s on s.id=a.shop_id join trip.channels c on c.title=s.category;
grant select,insert,update,delete on trip.channels,trip.shortcuts,trip.placements to yellow_trip_worker;
