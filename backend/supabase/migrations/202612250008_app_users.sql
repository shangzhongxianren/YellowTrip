alter table trip.profiles add column muted boolean not null default false;
-- Profiles are created only by App registration or by claiming a staff invitation.
create view trip.app_users as
 select p.id,p.nickname,u.email,p.created_at,p.enabled,p.muted
 from trip.profiles p join auth.users u on u.id=p.id
 where u.email_confirmed_at is not null
 and not exists(select from trip.admins a where a.user_id=p.id)
 and not exists(select from trip.admin_invites i where i.email=lower(u.email));
revoke all on trip.app_users from public,anon,authenticated;
grant select on trip.app_users to yellow_trip_worker;
create table trip.moderation_log(
 id bigint generated always as identity primary key,operator uuid not null references trip.admins,
 subject uuid not null,action text not null check(action in ('mute','unmute','ban','unban')),
 created_at timestamptz not null default now()
);
create function trip.moderate(operator_id uuid,target uuid,decision text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from trip.staff_access where user_id=operator_id and role in ('super_admin','admin') and enabled)
 or decision not in ('mute','unmute','ban','unban') then return false; end if;
 update trip.profiles set
 muted=case when decision in ('mute','unmute') then decision='mute' else muted end,
 enabled=case when decision in ('ban','unban') then decision='unban' else enabled end
 where id=target and exists(select from trip.app_users where id=target);
 if not found then return false; end if;
 insert into trip.moderation_log(operator,subject,action) values(operator_id,target,decision);
 return true;
end;
$$;
revoke all on function trip.moderate(uuid,uuid,text) from public,anon,authenticated;
grant execute on function trip.moderate(uuid,uuid,text) to yellow_trip_worker;
create index comments_by_user on trip.comments(user_id,created_at desc);
create index publications_by_user on trip.articles(author_id,published_at desc);
create index interaction_likes on trip.interactions(user_id,liked_at desc) where liked;
create index interaction_saves on trip.interactions(user_id,saved_at desc) where saved;
alter table trip.comment_likes add column liked_at timestamptz;
alter table trip.comment_likes alter column liked_at set default now();
