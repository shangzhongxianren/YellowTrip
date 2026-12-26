alter table trip.placements add column topics text[] not null default '{}'
  check (cardinality(topics) <= 8);
create index placement_topics on trip.placements using gin(topics);

-- Attribute only legacy official posts. Never replace an existing author.
create function trip.claim_official_posts() returns void language plpgsql
set search_path = '' as $$
declare owner_id uuid;
begin
 select user_id into owner_id from trip.staff_access where role='super_admin' and enabled;
 if owner_id is null then return; end if;
 update trip.articles a set author_id=owner_id from trip.placements p
 where p.post_id=a.id and p.official and a.author_id is null;
 insert into trip.follows(user_id,author_id)
 select user_id,owner_id from trip.editorial_followers where user_id<>owner_id
 on conflict do nothing;
 delete from trip.editorial_followers;
end;
$$;
revoke all on function trip.claim_official_posts() from public,anon,authenticated;
select trip.claim_official_posts();

-- A fresh database may not have a claimed super admin until first login.
create function trip.assign_initial_posts() returns trigger language plpgsql
set search_path = '' as $$
begin
 if exists(select from trip.staff_access where user_id=new.user_id and role='super_admin' and enabled)
 then perform trip.claim_official_posts(); end if;
 return new;
end;
$$;
revoke all on function trip.assign_initial_posts() from public,anon,authenticated;
create trigger initial_post_owner after insert on trip.admins
for each row execute function trip.assign_initial_posts();
