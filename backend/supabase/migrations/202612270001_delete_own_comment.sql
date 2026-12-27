-- Allow only this operation, without granting general comment UPDATE/DELETE.
create function trip.delete_own_comment(target uuid, actor_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
declare
  parent uuid;
begin
  select root_id into parent from trip.comments
    where id = target and user_id = actor_id for update;
  if not found then return false; end if;

  if parent is null then
    -- Each direct reply becomes a thread, retaining its own descendants.
    with recursive branches(id, head) as (
      select id, id from trip.comments where root_id = target and reply_to = target
      union all
      select c.id, b.head from trip.comments c join branches b on c.reply_to = b.id
        where c.root_id = target
    )
    update trip.comments c set
      root_id = case when c.id <> b.head then b.head end,
      reply_to = case when c.id <> b.head then c.reply_to end
      from branches b where c.id = b.id;
  else
    update trip.comments set reply_to = parent
      where root_id = parent and reply_to = target;
  end if;

  delete from trip.comment_likes where comment_id = target;
  delete from trip.comments where id = target and user_id = actor_id;
  return found;
end;
$$;
revoke all on function trip.delete_own_comment(uuid, uuid) from public;
grant execute on function trip.delete_own_comment(uuid, uuid) to yellow_trip_worker;
