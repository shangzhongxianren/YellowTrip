-- Optional distribution restrictions. Null means all markets.
alter table trip.placements add column feed_city text references trip.cities(id);
alter table trip.channels add column local_only boolean not null default false;
create table trip.feed_hidden_posts (
 user_id uuid references trip.profiles(id) on delete cascade,
 post_id text references trip.articles(id) on delete cascade,
 primary key(user_id,post_id)
);
create table trip.feed_blocked_authors (
 user_id uuid references trip.profiles(id) on delete cascade,
 author_id uuid references trip.profiles(id) on delete cascade,
 primary key(user_id,author_id)
);
create index feed_reverse_blocks on trip.feed_blocked_authors(author_id,user_id);
grant select,insert,delete on trip.feed_hidden_posts,trip.feed_blocked_authors to yellow_trip_worker;

-- Freeze the purchased market; subsequent article edits cannot move a paid campaign.
alter table trip.campaigns add column target_city text references trip.cities(id);
update trip.campaigns c set target_city=r.city_id from trip.articles a join trip.regions r on r.id=a.region_id where c.post_id=a.id;
-- A rolling deployment may briefly serve purchases from a V1 worker.
create function trip.default_campaign_city() returns trigger language plpgsql set search_path=pg_catalog as $$
begin
 select r.city_id into new.target_city from trip.articles a join trip.regions r on r.id=a.region_id where a.id=new.post_id;
 return new;
end;
$$;
create trigger campaign_city before insert on trip.campaigns for each row when(new.target_city is null) execute function trip.default_campaign_city();
alter table trip.campaigns alter column target_city set not null;
create index campaigns_market on trip.campaigns(target_city,post_id) include(id,tier,mode) where status='active';
-- Existing interaction_history, interaction_likes and interaction_saves serve viewer history.
-- Reuse articles_feed, articles_geo and publications_analytics for regional, spatial and publication filters.
alter table trip.cities add column billing_timezone text;
update trip.cities set billing_timezone=case country_id when 'jp' then 'Asia/Tokyo' when 'cn' then 'Asia/Shanghai' end;

-- This projection is only for the selected feed cards. The regular catalog
-- aggregates all viewer history and comments, which a feed page does not use.
create view trip.feed_cards as
select a.*,r.name region,r.city,r.country,s.name shop,s.address,s.category,s.active,
 coalesce(p.nickname,'Yellow Trip') author,
 (select count(*)::int from trip.interactions i join trip.profiles u on u.id=i.user_id
  where i.post_id=a.id and i.liked and u.enabled) likes,
 0 saves,0 views,0 valid_likes,0 comments,ca.id campaign_id,ca.tier,ca.mode campaign_mode
from trip.articles a join trip.regions r on r.id=a.region_id left join trip.shops s on s.id=a.shop_id
left join trip.profiles p on p.id=a.author_id
left join trip.campaigns ca on ca.post_id=a.id and ca.shop_id=s.id and ca.status='active'
 and ca.expires_at>now() and ca.remaining>0 and ca.locked_minor>=ca.unit_minor
 and (ca.mode<>'time' or ca.last_tick+ca.remaining*interval '1 minute'>now())
where coalesce(p.enabled,true) and coalesce(s.active,true);
grant select on trip.feed_cards to yellow_trip_worker;
create index feed_public_likes on trip.interactions(post_id,user_id) where liked;

-- A hot read joins one small row per article. Dirty/expired articles alone use
-- the exact live aggregate until the next cron tick, including the 30-day boundary.
create table trip.feed_metrics(
 post_id text primary key references trip.articles on delete cascade,
 views integer not null default 0, valid_likes integer not null default 0,
 valid_until timestamptz not null default '-infinity'
);
create index feed_metrics_due on trip.feed_metrics(valid_until,post_id);
grant select on trip.feed_metrics to yellow_trip_worker;
create function trip.live_metrics(article text)
returns table(views integer, valid_likes integer, valid_until timestamptz)
language sql stable security invoker rows 1 as $$
 select count(*)::int,count(*) filter(where i.liked)::int,coalesce(min(i.viewed_at)+interval '30 days','infinity'::timestamptz)
 from trip.interactions i join trip.profiles p on p.id=i.user_id
 join trip.articles a on a.id=i.post_id
 where i.post_id=article and i.viewed_at>now()-interval '30 days'
 and p.enabled and p.trusted and i.user_id is distinct from a.author_id
 and not exists(select 1 from trip.shop_staff s where s.shop_id=a.shop_id and s.user_id=i.user_id)
$$;
revoke all on function trip.live_metrics(text) from public;
grant execute on function trip.live_metrics(text) to yellow_trip_worker;
insert into trip.feed_metrics select post_id,views,valid_likes,coalesce(expiry,'infinity')
 from trip.stats join (select post_id,min(viewed_at)+interval '30 days' expiry from trip.interactions
 where viewed_at>now()-interval '30 days' group by post_id) e using(post_id);

create function trip.dirty_metrics() returns trigger language plpgsql security definer set search_path=pg_catalog as $$
begin
 if tg_table_name='profiles' then
   update trip.feed_metrics set valid_until='-infinity' where post_id in
   (select post_id from trip.interactions where user_id=new.id);
 elsif tg_table_name='articles' then
   update trip.feed_metrics set valid_until='-infinity' where post_id=new.id;
 elsif tg_table_name='shop_staff' then
   update trip.feed_metrics set valid_until='-infinity' where post_id in
   (select id from trip.articles where shop_id in (old.shop_id,new.shop_id));
 else
   if tg_op='UPDATE' and old.post_id<>new.post_id then
     update trip.feed_metrics set valid_until='-infinity' where post_id=old.post_id;
   end if;
   if tg_op='DELETE' then
     update trip.feed_metrics set valid_until='-infinity' where post_id=old.post_id;
   else
     insert into trip.feed_metrics(post_id) values(new.post_id)
     on conflict(post_id) do update set valid_until='-infinity';
   end if;
 end if;
 return null;
end;
$$;
revoke all on function trip.dirty_metrics() from public;
create trigger feed_interaction after insert or delete or update of liked,viewed_at,post_id,user_id on trip.interactions for each row execute function trip.dirty_metrics();
create trigger feed_profile after update of enabled,trusted on trip.profiles for each row execute function trip.dirty_metrics();
create trigger feed_article after update of author_id,shop_id on trip.articles for each row execute function trip.dirty_metrics();
create trigger feed_staff after insert or update or delete on trip.shop_staff for each row execute function trip.dirty_metrics();

create function trip.refresh_feed_metrics() returns void language plpgsql security definer set search_path=pg_catalog as $$
declare batch text[];
begin
 select array_agg(post_id) into batch from (select post_id from trip.feed_metrics
 where valid_until<=now() order by valid_until,post_id limit 500 for update skip locked) pending;
 -- Lock and recompute in separate statements so committed changes are visible.
 update trip.feed_metrics m set (views,valid_likes,valid_until)=(select * from trip.live_metrics(m.post_id))
 where m.post_id=any(batch);
end;
$$;
revoke all on function trip.refresh_feed_metrics() from public;
grant execute on function trip.refresh_feed_metrics() to yellow_trip_worker;

create or replace function trip.settle() returns void language plpgsql set search_path='' as $$
declare plan trip.campaigns; units integer; charge integer; refund integer;
begin
 delete from trip.impressions where confirmed_at is null and created_at<=now()-interval '2 minutes';
 delete from trip.snapshots where created_at<=now()-interval '10 minutes';
 for plan in select * from trip.campaigns where status='active' and
 (expires_at<=now() or (mode='time' and last_tick<=now()-interval '1 minute')) order by id for update skip locked
 loop
   units:=0;
   if plan.mode='time' and exists(select 1 from trip.articles a join trip.shops s on s.id=a.shop_id
    left join trip.profiles p on p.id=a.author_id
    where a.id=plan.post_id and a.shop_id=plan.shop_id and a.published_at<=now() and s.active and coalesce(p.enabled,true)) then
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
