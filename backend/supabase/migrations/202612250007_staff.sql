\getenv owner_email BOOTSTRAP_ADMIN_EMAIL
-- Keep the roster after first login. A verified email binds to one Supabase UID.
alter table trip.admin_invites
 add column name text not null default '管理员' check (length(trim(name)) between 1 and 20),
 add column role text not null default 'admin' check (role in ('super_admin','admin','reviewer')),
 add column enabled boolean not null default true,
 add column subject uuid unique references auth.users(id) on delete cascade,
 add constraint normalized_email check (email=lower(trim(email)) and email like '%@%');
create unique index single_owner on trip.admin_invites(role) where role='super_admin';
insert into trip.admin_invites(email,subject,enabled)
 select lower(u.email),u.id,a.enabled from trip.admins a join auth.users u on u.id=a.user_id
 where u.email_confirmed_at is not null
 on conflict(email) do update set subject=excluded.subject,enabled=excluded.enabled;
insert into trip.admin_invites(email,name,role)
 values(lower(trim(:'owner_email')),'超级管理员','super_admin')
 on conflict(email) do update set role='super_admin',name='超级管理员',enabled=true;

create view trip.staff_access as
 select a.user_id,i.name,i.role,(a.enabled and i.enabled and p.enabled) as enabled
 from trip.admins a join trip.admin_invites i on i.subject=a.user_id
 join trip.profiles p on p.id=a.user_id
 join auth.users u on u.id=a.user_id and lower(u.email)=i.email and u.email_confirmed_at is not null;
revoke all on trip.staff_access,trip.admin_invites from public, anon, authenticated;
grant select on trip.staff_access,trip.admin_invites to yellow_trip_worker;

create or replace function trip.claim_invite(subject uuid) returns void language plpgsql
security definer set search_path = '' as $$
declare staff_name text;
begin
 update trip.admin_invites i set subject=$1
 where i.email=(select lower(u.email) from auth.users u where u.id=$1 and u.email_confirmed_at is not null)
 and i.enabled and i.subject is null
 and not exists(select from trip.admin_invites existing where existing.subject=$1)
 returning i.name into staff_name;
 if found then
   insert into trip.profiles(id,nickname) values($1,staff_name) on conflict do nothing;
   insert into trip.admins(user_id) values($1) on conflict do nothing;
 end if;
end;
$$;

create function trip.save_staff(operator_id uuid, address text, display_name text, access_role text, active boolean, editing boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if access_role not in ('admin','reviewer') or not exists(
   select from trip.staff_access where user_id=operator_id and role='super_admin' and enabled
 ) then return false; end if;
 if editing then
   update trip.admin_invites set name=display_name,role=access_role,enabled=active
   where email=address and role<>'super_admin';
 else
   insert into trip.admin_invites(email,name,role,enabled) values(address,display_name,access_role,active)
   on conflict do nothing;
 end if;
 return found;
end;
$$;
revoke all on function trip.save_staff(uuid,text,text,text,boolean,boolean) from public,anon,authenticated;
grant execute on function trip.save_staff(uuid,text,text,text,boolean,boolean) to yellow_trip_worker;
