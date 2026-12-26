-- Thread lookup does not carry the post ID. The post-first index cannot serve it.
create index comments_replies_page on trip.comments(root_id,created_at desc,id) where root_id is not null;
create index comments_roots_page on trip.comments(post_id,created_at desc,id) where root_id is null;
create index comments_member_post on trip.comments(user_id,post_id);
create index messages_recipient_time on trip.messages(recipient,created_at desc);
create index messages_unread on trip.messages(recipient) where not seen;
create index impressions_expiry on trip.impressions(created_at) where confirmed_at is null;
create index campaigns_expiry on trip.campaigns(expires_at) where status='active';
create index campaigns_tick on trip.campaigns(last_tick) where status='active' and mode='time';
create index tickets_expiry on trip.tickets(expires_at);
create index challenges_expiry on trip.email_challenges(created_at);
create index limits_expiry on trip.send_limits(starts);
create index views_confirmed_analytics on trip.views(confirmed_at) include (user_id) where confirmed_at is not null;
create index publications_analytics on trip.articles(published_at) where published_at is not null;
create index comments_analytics on trip.comments(created_at);
