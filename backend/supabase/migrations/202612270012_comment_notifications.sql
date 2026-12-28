alter table trip.profiles
  add column comment_notifications boolean not null default true;
grant update(comment_notifications) on trip.profiles to yellow_trip_worker;
