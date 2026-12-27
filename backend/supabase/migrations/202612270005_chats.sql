alter table trip.admin_invites drop constraint admin_invites_role_check,
 add column shop_id text references trip.shops,
 add check(role in ('super_admin','admin','support','merchant','reviewer')),
 add check((role='merchant')=(shop_id is not null));
drop index trip.single_owner;
drop function trip.save_staff(uuid,text,text,text,boolean,boolean);
create function trip.save_staff(operator_id uuid,address text,display_name text,access_role text,active boolean,editing boolean,store_id text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 -- A regular admin can maintain names, but cannot grant or revoke access.
 if editing and exists(select from trip.staff_access where user_id=operator_id and role='admin' and enabled) then
  update trip.admin_invites set name=display_name where email=address and role=access_role and role<>'super_admin'
   and enabled=active and shop_id is not distinct from store_id;
  return found;
 end if;
 if not exists(select from trip.staff_access where user_id=operator_id and role='super_admin' and enabled)
 or (access_role='merchant')<>(store_id is not null)
 or (store_id is not null and not exists(select from trip.shops where id=store_id)) then return false; end if;
 if editing then
  update trip.admin_invites set name=display_name,role=access_role,enabled=active,shop_id=store_id
  where email=address and subject is distinct from operator_id;
 else
  insert into trip.admin_invites(email,name,role,enabled,shop_id) values(address,display_name,access_role,active,store_id)
  on conflict do nothing;
 end if;
 return found;
end;
$$;
revoke all on function trip.save_staff(uuid,text,text,text,boolean,boolean,text) from public,anon,authenticated;
grant execute on function trip.save_staff(uuid,text,text,text,boolean,boolean,text) to yellow_trip_worker;
create or replace view trip.merchant_access as
 select m.user_id,m.shop_id from trip.shop_staff m join trip.app_users u on m.user_id=u.id and u.enabled where m.manages
 union all
 select a.user_id,i.shop_id from trip.staff_access a join trip.admin_invites i on i.subject=a.user_id where a.enabled and a.role='merchant';

-- Serialize store saves with role changes, including legacy app-user bindings.
create function trip.lock_store_access(uid uuid, store text) returns boolean
 language plpgsql security definer set search_path='' as $$
begin
 perform 1 from trip.admin_invites where subject=uid for share;
 perform 1 from trip.shop_staff where user_id=uid and manages for share;
 return exists(select from trip.merchant_access where user_id=uid and shop_id=store);
end;
$$;
revoke all on function trip.lock_store_access(uuid,text) from public,anon,authenticated;
grant execute on function trip.lock_store_access(uuid,text) to yellow_trip_worker;

create table trip.chats(
 id uuid primary key default gen_random_uuid(),
 customer uuid not null references trip.profiles,
 shop_id text not null references trip.shops,
 updated timestamptz not null default now(),
 preview text not null default '',
 unique(customer,shop_id)
);
create index chat_store on trip.chats(shop_id,updated desc);
create index chat_recent on trip.chats(updated desc);
create table trip.chat_lines(
 id uuid primary key default gen_random_uuid(),
 seq bigint generated always as identity unique,
 chat uuid not null references trip.chats on delete cascade,
 sender uuid not null references trip.profiles,
 staff boolean not null,
 request_id uuid not null,
 body text not null,
 product jsonb,
 created timestamptz not null default clock_timestamp(),
 seen boolean not null default false,
 unique(chat,sender,request_id)
);
create index chat_history on trip.chat_lines(chat,seq desc);
create index chat_pending on trip.chat_lines(chat,staff) where not seen;
grant select,insert,update on trip.chats,trip.chat_lines to yellow_trip_worker;
alter table trip.messages drop constraint messages_kind_check,
 add constraint messages_kind_check check(kind in ('post_like','post_comment','comment_like','comment_reply','chat')),
 add column chat_line uuid references trip.chat_lines on delete cascade;
create index chat_delivery on trip.messages(chat_line) where chat_line is not null;
