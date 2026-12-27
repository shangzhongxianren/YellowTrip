-- Reject collisions at the database boundary, including concurrent writes.
create unique index profiles_nickname_unique on trip.profiles (lower(btrim(nickname)));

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
   -- A staff display name can be taken already. Keep the existing user's name.
   loop
     insert into trip.profiles(id,nickname) values($1,staff_name) on conflict do nothing;
     exit when found or exists (select 1 from trip.profiles where id=$1);
     staff_name := left(staff_name, 11) || '_' || left(gen_random_uuid()::text, 8);
   end loop;
   insert into trip.admins(user_id) values($1) on conflict do nothing;
 end if;
end;
$$;
