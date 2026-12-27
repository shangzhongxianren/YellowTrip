-- Only the root author can explicitly remove an entire thread.
-- Keep the single-comment endpoint compatible with older confirmation dialogs.
create function trip.delete_own_thread(target uuid, actor_id uuid)
returns boolean language plpgsql security definer set search_path = pg_catalog
as $$
begin
  perform 1 from trip.comments
    where id = target and root_id is null and user_id = actor_id for update;
  if not found then return false; end if;

  -- Lock replies before removing likes. FK checks serialize new likes and replies.
  perform 1 from trip.comments where root_id = target order by id for update;
  delete from trip.comment_likes l using trip.comments c
    where l.comment_id = c.id and (c.id = target or c.root_id = target);
  delete from trip.comments where id = target or root_id = target;
  return found;
end;
$$;
revoke all on function trip.delete_own_thread(uuid, uuid) from public;
grant execute on function trip.delete_own_thread(uuid, uuid) to yellow_trip_worker;
