grant usage on schema gis to yellow_trip_worker;
create table trip.regions(
 id text primary key, country text not null, city text not null, name text not null,
 unique(country,city,name)
);
insert into trip.regions values ('sz','中国','深圳','南山区'),('dp','中国','深圳','大鹏新区'),('lh','中国','深圳','罗湖区'),('gz','中国','广州','天河区'),('sh','中国','上海','黄浦区'),('tokyo','日本','东京','新宿区');
create table trip.shops(
 id text primary key, name text not null, category text not null, region text not null references trip.regions,
 address text not null,active boolean not null default true,
 balance_minor integer not null default 0 check(balance_minor>=0),
 locked_minor integer not null default 0 check(locked_minor>=0),
 created_at timestamptz not null default now(), unique(region,name)
);
create table trip.articles(
 id text primary key, title text not null, shop_id text references trip.shops,region_id text not null references trip.regions,
 author_id uuid references trip.profiles, place text not null,lat double precision,lng double precision,
 point gis.geography(Point,4326) generated always as
 (gis.st_setsrid(gis.st_makepoint(lng,lat),4326)::gis.geography) stored,
 maps text not null default '',video boolean not null default false, blocks jsonb not null,
 weight integer not null default 0 check(weight between 0 and 1000),
 published_at timestamptz, created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 check((lat is null)=(lng is null)),check(lat between -90 and 90 and lng between -180 and 180)
);
create index articles_geo on trip.articles using gist(point);
create index articles_feed on trip.articles(region_id,published_at desc,id);
create table trip.shop_staff(shop_id text references trip.shops,user_id uuid references trip.profiles,primary key(shop_id,user_id));
alter table trip.profiles add column trusted boolean not null default true;
create table trip.interactions(
 post_id text references trip.articles,user_id uuid references trip.profiles on delete cascade,
 liked boolean not null default false,saved boolean not null default false,viewed_at timestamptz,liked_at timestamptz,saved_at timestamptz,
 primary key(post_id,user_id)
);
create index interaction_history on trip.interactions(user_id,viewed_at);
create table trip.views(
 id uuid primary key default gen_random_uuid(),post_id text not null references trip.articles,
 user_id uuid references trip.profiles on delete cascade,created_at timestamptz not null default now(), confirmed_at timestamptz
);
create index views_time on trip.views(created_at);
create table trip.follows(user_id uuid references trip.profiles on delete cascade, author_id uuid references trip.profiles on delete cascade,primary key(user_id,author_id),check(user_id<>author_id));
create table trip.comments(
 id uuid primary key default gen_random_uuid(),post_id text not null references trip.articles,
 user_id uuid not null references trip.profiles, content text not null,created_at timestamptz not null default now(),
 root_id uuid references trip.comments,reply_to uuid references trip.comments,request_key text not null,unique(user_id,request_key)
);
create index comments_post on trip.comments(post_id,root_id,created_at desc);
create table trip.comment_likes(comment_id uuid references trip.comments,user_id uuid references trip.profiles,primary key(comment_id,user_id));
create table trip.credits(
 id uuid primary key default gen_random_uuid(),shop_id text not null references trip.shops,
 amount_minor integer not null check(amount_minor between 10000 and 1000000 and amount_minor%100=0),
 after_minor integer not null, ref text unique not null,memo text not null,
 operator uuid not null references trip.admins,created_at timestamptz not null default now()
);
create index credits_time on trip.credits(shop_id,created_at);
create table trip.campaigns(
 id text primary key,shop_id text not null references trip.shops,post_id text not null references trip.articles,
 operator uuid not null references trip.admins, tier text not null check(tier in ('basic','priority','premium')),
 mode text not null check(mode in ('time','impression')),quantity integer not null,remaining integer not null check(remaining>=0),
 unit_minor integer not null check(unit_minor>0),locked_minor integer not null check(locked_minor>=0),
 status text not null default 'active',created_at timestamptz not null default now(),last_tick timestamptz not null default now(),
 expires_at timestamptz not null default now()+interval '30 days'
);
create unique index one_campaign on trip.campaigns(post_id) where status='active';
create table trip.journal(
 id uuid primary key default gen_random_uuid(), shop_id text references trip.shops, reference text not null unique,
 debit text not null,credit text not null,amount_minor integer not null check(amount_minor>0),
 operator uuid references trip.admins, created_at timestamptz not null default now(),check(debit<>credit)
);
create table trip.impressions(
 id uuid primary key default gen_random_uuid(),campaign_id text references trip.campaigns,post_id text references trip.articles,
 user_id uuid references trip.profiles, local_day date not null, created_at timestamptz not null default now(),confirmed_at timestamptz,
 unique(post_id,user_id,local_day)
);
create index impressions_pending on trip.impressions(campaign_id,created_at) where confirmed_at is null;
create table trip.snapshots(
 id uuid primary key default gen_random_uuid(), audience text not null,items jsonb not null,created_at timestamptz not null default now()
);
create index snapshots_age on trip.snapshots(created_at);
create view trip.stats as
select i.post_id,
 count(*) filter(where i.liked and u.enabled)::int likes,
 count(*) filter(where i.saved and u.enabled)::int saves,
 count(*) filter(where i.viewed_at>now()-interval '30 days' and u.enabled and u.trusted and i.user_id is distinct from a.author_id and staff.user_id is null)::int views,
 count(*) filter(where i.liked and i.viewed_at>now()-interval '30 days' and u.enabled and u.trusted and i.user_id is distinct from a.author_id and staff.user_id is null)::int valid_likes
from trip.interactions i join trip.articles a on a.id=i.post_id join trip.profiles u on u.id=i.user_id
left join trip.shop_staff staff on staff.user_id=i.user_id and staff.shop_id=a.shop_id group by i.post_id;
grant select,insert,update on trip.regions,trip.shops,trip.articles,trip.interactions,trip.views,trip.campaigns to yellow_trip_worker;
grant select,insert on trip.comments,trip.credits,trip.journal to yellow_trip_worker;
grant select on trip.stats,trip.shop_staff to yellow_trip_worker;
grant select,insert,update,delete on trip.impressions,trip.snapshots,trip.comment_likes,trip.follows to yellow_trip_worker;

-- Initial test content uses the existing local photo atlas. No synthetic likes or credits.
insert into trip.shops(id,name,region,address,category) values
 ('sea','听海·海景民宿','dp','大鹏半岛','住宿'),('bbq','巷里炭火烧烤','sz','桂庙路','餐饮'),
 ('art','红砖艺术空间','sz','华侨城','展览'),('hill','山间小舍','lh','梧桐山','住宿'),('coffee','橙光咖啡','sz','南头古城','咖啡');
insert into trip.articles(id,title,shop_id,region_id,place,lat,lng,blocks,published_at)
select s.id,v.title,s.id,s.region,s.address,v.lat,v.lng,
 jsonb_build_array(jsonb_build_object('type','image','value','https://mock.yellowtrip.example/photos/'||v.tile),
 jsonb_build_object('type','text','value',v.body)),now()-v.age*interval '1 hour'
from trip.shops s join (values
 ('sea','推开窗就是海，这家民宿适合慢慢住',22.594,114.495,2,'在大鹏半岛住了两晚，最喜欢清晨推开窗的那一刻。沿着海边小路往东走，十分钟就能到一片安静的沙滩。',12),
 ('bbq','下班后，一起去巷子里吃炭火烤串',22.529,113.933,1,'从地铁站出来拐进第二条小巷，跟着炭火香就能找到。等第一盘烤串上桌的时间，刚好够朋友们到齐。',4),
 ('art','从红砖到光影，周末逛展好去处',22.537,113.990,0,'旧厂房的红砖墙保留了下来，下午三点，窗框的影子正好投在走廊上。',18),
 ('hill','躲进山林，沿着溪流散步的半日路线',22.580,114.200,8,'周末从梧桐山脚出发，沿着溪边的石阶走了一段。',28),
 ('coffee','街角咖啡馆的午后时光',22.545,113.923,3,'藏在街角的小店，窗边只有两个座位。点一杯手冲，慢慢从清晨坐到午后。',1)
) as v(id,title,lat,lng,tile,body,age) on s.id=v.id;

create view trip.catalog as
select a.*,r.name region,r.city,r.country,s.name shop,s.address,s.category,s.active,coalesce(p.nickname,'Yellow Trip') author,
 coalesce(st.likes,0) likes,coalesce(st.saves,0) saves,coalesce(st.views,0) views,coalesce(st.valid_likes,0) valid_likes,
 (select count(*)::int from trip.comments co where co.post_id=a.id) comments,
 ca.id campaign_id,ca.tier,ca.mode campaign_mode
from trip.articles a join trip.regions r on r.id=a.region_id left join trip.shops s on s.id=a.shop_id
left join trip.profiles p on p.id=a.author_id left join trip.stats st on st.post_id=a.id
left join trip.campaigns ca on ca.post_id=a.id and ca.shop_id=s.id and s.active and ca.status='active' and ca.expires_at>now() and ca.remaining>0 and ca.locked_minor>=ca.unit_minor
where coalesce(p.enabled,true);
grant select on trip.catalog to yellow_trip_worker;
create function trip.settle() returns void language plpgsql set search_path='' as $$
declare plan trip.campaigns; units integer; charge integer; refund integer;
begin
 delete from trip.impressions where confirmed_at is null and created_at<=now()-interval '2 minutes';
 delete from trip.snapshots where created_at<=now()-interval '10 minutes';
 for plan in select * from trip.campaigns where status='active' and
 (expires_at<=now() or (mode='time' and last_tick<=now()-interval '1 minute')) order by id for update skip locked
 loop
   units:=0;
   if plan.mode='time' and exists(select 1 from trip.catalog where id=plan.post_id and active and views>=100 and
    0.6*least(1,ln(1+valid_likes)/ln(201))+0.4*least(1,(valid_likes+2.0)/(views+100)/0.08)>=0.35) then
     units:=least(plan.remaining,floor(extract(epoch from least(now(),plan.expires_at)-plan.last_tick)/60)::int);
   end if;
   charge:=units*plan.unit_minor;
   refund:=case when plan.expires_at<=now() then plan.locked_minor-charge else 0 end;
   update trip.campaigns set remaining=remaining-units,locked_minor=locked_minor-charge-refund,
    last_tick=case when units=0 then now() else last_tick+units*interval '1 minute' end,
    status=case when plan.expires_at<=now() or remaining=units then 'ended' else status end where id=plan.id;
   if charge+refund>0 then
    update trip.shops set balance_minor=balance_minor+refund,locked_minor=locked_minor-charge-refund where id=plan.shop_id;
   end if;
   if charge>0 then
    insert into trip.journal(shop_id,reference,debit,credit,amount_minor) values(plan.shop_id,'time:'||plan.id||':'||plan.remaining,'locked','revenue',charge);
   end if;
   if refund>0 then
    insert into trip.journal(shop_id,reference,debit,credit,amount_minor) values(plan.shop_id,'refund:'||plan.id,'locked','available',refund);
   end if;
 end loop;
end;
$$;
revoke all on function trip.settle() from public, anon, authenticated;
grant execute on function trip.settle() to yellow_trip_worker;


create table trip.messages(
 id uuid primary key default gen_random_uuid(),recipient uuid not null references trip.profiles on delete cascade,
 sender uuid not null references trip.profiles, body text not null, seen boolean not null default false,created_at timestamptz not null default now()
);
grant select,insert,update on trip.messages to yellow_trip_worker;
