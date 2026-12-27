import type postgres from "postgres";
// Both the first ranking pass and later hydration must enforce these rules.
// Aliases a and pl are the public article and its placement, respectively.
export function feedScope(
  sql: postgres.Sql,
  user?: string,
  city?: string,
  channel?: string,
) {
  return sql`and (pl.feed_city is null or pl.feed_city=${city ?? null})
${
  channel
    ? sql`and exists(select 1 from trip.channels ch where ch.id=${channel} and
 (not ch.local_only or a.region_id in (select id from trip.regions where city_id=${city ?? null})))`
    : sql``
}
${
  user
    ? sql`and not exists(select 1 from trip.feed_hidden_posts hidden where hidden.user_id=${user} and hidden.post_id=a.id)
and not exists(select 1 from trip.feed_blocked_authors b where b.user_id=${user} and b.author_id=a.author_id)
and not exists(select 1 from trip.feed_blocked_authors b where b.author_id=${user} and b.user_id=a.author_id)`
    : sql``
}`;
}
