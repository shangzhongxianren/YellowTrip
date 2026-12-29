-- Expose only verified email accounts to the worker, without access to credentials.
create view trip.password_accounts as
 select id,lower(email) as email from auth.users
 where email_confirmed_at is not null and email is not null
 and coalesce(raw_app_meta_data->>'provider','email')='email';
revoke all on trip.password_accounts from public,anon,authenticated;
grant select on trip.password_accounts to yellow_trip_worker;
