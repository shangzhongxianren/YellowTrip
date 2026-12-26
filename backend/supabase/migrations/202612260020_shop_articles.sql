create index articles_shop_timeline on trip.articles(shop_id,created_at,id) where published_at is not null;
