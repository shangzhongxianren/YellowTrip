import assert from "node:assert/strict";
import { withDatabase } from "../src/database.ts";
import { candidates, marketFor } from "../src/candidates.ts";

// Runs only against the integration script's disposable triptest database.
export async function verifyFeed(call, connection, owner, session) {
  const sql = (...args) => withDatabase(connection, (db) => db(...args));
  const city = "feed?mode=city&regionId=sz&locale=zh&limit=4";
  const local = { mode: "city", regionId: "sz", locale: "zh" };
  const market = await withDatabase(connection, (db) => marketFor(db, local));
  const page = (query, token = session.token) => call(query, undefined, token);
  const geo = await page("feed?mode=city&regionId=tokyo&locale=zh&limit=4");
  assert.equal(geo.items.length, 4);
  assert.ok(
    geo.items.every(
      (i) =>
        i.locationLabel === "中国 · 深圳" && !i.promoted && !i.impressionId,
    ),
  );
  const global = await page("feed?mode=city&locale=zh&limit=4");
  assert.ok(global.items.length && !global.items.some((x) => x.promoted));
  const nearby = await page("feed?mode=nearby&lat=0&lng=0&regionId=sz&limit=4");
  assert.ok(
    nearby.items.length &&
      nearby.items.every((x) => x.outsideNearby && !x.promoted),
  );
  const manual = await page("feed?mode=city&regionId=sz&lat=35.68&lng=139.65");
  assert.ok(manual.items.every((x) => x.distanceM === null));
  await sql`insert into trip.channels(id,title,position) values('v2test','V2 test',900)`;
  await sql`insert into trip.articles(id,title,region_id,place,blocks,published_at,shop_id,weight,lat,lng)
 select 'v2-'||i,'post '||i,case when i=0 then 'tokyo' when i=1 then 'gz' else 'sz' end,'location','[]',now()-i*interval '1 minute',
 'coffee',0,case when i>=2 then 22.54 end,case when i>=2 then 114.05 end
 from generate_series(0,140) i`;
  await sql`insert into trip.placements(post_id,channel_id) select id,'v2test' from trip.articles where id like 'v2-%'`;
  const filter =
    "feed?mode=channel&regionId=sz&locale=zh&channelId=v2test&limit=4";
  const q = { ...local, mode: "channel", channelId: "v2test" };
  const first = await page(filter);
  assert.equal(first.items[0].id, "v2-2");
  const replay = filter + "&cursor=" + first.nextCursor;
  await call(replay, undefined, owner.token, 400);
  await call(
    replay.replace("regionId=sz", "regionId=gz"),
    undefined,
    session.token,
    400,
  );
  await sql`update trip.articles set weight=1000 where id='v2-99'`;
  const second = await page(replay);
  assert.equal(second.items[0].id, "v2-6");
  assert.deepEqual(await page(replay), second);
  const ids = [...first.items, ...second.items].map((x) => x.id);
  let cursor = second.nextCursor;
  while (cursor) {
    const more = await page(filter + "&cursor=" + cursor);
    ids.push(...more.items.map((x) => x.id));
    cursor = more.nextCursor;
    assert.ok(ids.length <= 141);
  }
  assert.equal(new Set(ids).size, 141);
  assert.deepEqual(ids.slice(-2), ["v2-1", "v2-0"]);
  const another = await page(filter);
  const blocked = await page(filter + "&cursor=" + another.nextCursor);
  const checkpoint = await page(filter);
  const [hidden, withdrawn, restricted] = blocked.items.map((x) => x.id);
  await sql`insert into trip.feed_hidden_posts values(${session.userId},${hidden})`;
  await sql`update trip.articles set published_at=null where id=${withdrawn}`;
  await sql`update trip.placements set feed_city='tokyo-city' where post_id=${restricted}`;
  const filled = await page(filter + "&cursor=" + checkpoint.nextCursor);
  assert.equal(filled.items.length, 4);
  assert.ok(
    filled.items.every((x) => ![hidden, withdrawn, restricted].includes(x.id)),
  );
  await sql`update trip.channels set local_only=true where id='v2test'`;
  const scoped = await page(filter.replace("regionId=sz", "regionId=tokyo"));
  assert.deepEqual(
    scoped.items.map((x) => x.id),
    ["v2-0"],
  );
  await sql`update trip.channels set local_only=false where id='v2test'`;
  await sql`update trip.placements set feed_city=null where post_id=${restricted}`;
  const twelve = await page(city.replace("limit=4", "limit=12"));
  assert.equal(twelve.items[11].id, "v2-0");
  const close = await page("feed?mode=nearby&lat=22.54&lng=114.05&limit=12");
  assert.ok(
    close.items.length &&
      close.items.every((x) => !x.outsideNearby && x.distanceM <= 20000),
  );
  const metric = async () =>
    (await withDatabase(connection, (db) => candidates(db, q, market))).find(
      (x) => x.id === "v2-120",
    ).quality;
  const before = await metric();
  await sql`insert into trip.interactions(post_id,user_id,liked,viewed_at) values('v2-120',${session.userId},true,now())`;
  assert.equal(await metric(), before, "staff likes must not boost a merchant");
  await sql`update trip.articles set shop_id=null where id='v2-120'`;
  const liked = await metric();
  assert.ok(liked > before);
  await sql`select trip.refresh_feed_metrics()`;
  assert.equal(await metric(), liked);
  await sql`update trip.interactions set viewed_at=now()-interval '31 days' where post_id='v2-120'`;
  assert.equal(await metric(), before);
  const plan = {
    id: "v2test",
    shopId: "coffee",
    postId: "v2-140",
    tier: "basic",
    mode: "impression",
    quantity: 1000,
  };
  await call(
    "admin/credits",
    { shopId: "coffee", amountMinor: 100000, ref: "TEST-V2", memo: "" },
    owner.token,
  );
  await call("admin/campaigns", plan, owner.token);
  await call("admin/campaigns", plan, owner.token);
  await call(
    "admin/campaigns",
    { ...plan, targetCityId: "tokyo-city" },
    owner.token,
    409,
  );
  const videos = await page(filter + "&surface=video");
  assert.equal(videos.items.length, 0);
  const guest = await call(filter);
  assert.ok(guest.items.every((x) => !x.promoted));
  const paid = (await page(filter)).items[0];
  assert.equal(paid.id, "v2-140");
  assert.ok(paid.promoted && paid.impressionId);
  await sql`update trip.impressions set created_at=now()+interval '1 second' where id=${paid.impressionId}`;
  await call(
    "posts/v2-140/impression",
    { proof: paid.impressionId },
    session.token,
  );
  const [early] =
    await sql`select remaining from trip.campaigns where id='v2test'`;
  assert.equal(early.remaining, 1000);
  const other = await page(filter.replace("regionId=sz", "regionId=tokyo"));
  assert.ok(other.items.every((x) => !x.promoted));
  await sql`update trip.impressions set created_at=now()-interval '2 seconds' where id=${paid.impressionId}`;
  for (let i = 0; i < 2; i++)
    await call(
      "posts/v2-140/impression",
      { proof: paid.impressionId },
      session.token,
    );
  const [bill] =
    await sql`select remaining,locked_minor from trip.campaigns where id='v2test'`;
  assert.deepEqual([bill.remaining, bill.locked_minor], [999, 1998]);
  await sql`update trip.articles set shop_id='coffee' where id='v2-139'`;
  await call(
    "admin/campaigns",
    {
      ...plan,
      id: "v2timer",
      postId: "v2-139",
      mode: "time",
      quantity: 6,
      tier: "premium",
      targetCityId: "tokyo-city",
    },
    owner.token,
  );
  const exported = await page(filter.replace("regionId=sz", "regionId=tokyo"));
  assert.equal(exported.items[0].id, "v2-139");
  assert.ok(exported.items[0].promoted && !exported.items[0].impressionId);
  await sql`update trip.campaigns set last_tick=now()-interval '2 minutes' where id='v2timer'`;
  await sql`select trip.settle()`;
  const [timer] =
    await sql`select remaining,locked_minor from trip.campaigns where id='v2timer'`;
  assert.deepEqual([timer.remaining, timer.locked_minor], [358, 7160]);
  await sql`update trip.articles set published_at=null where id like 'v2-%' and id<>'v2-0'`;
  await sql`update trip.snapshots set created_at=now()-interval '11 minutes' where id=${first.nextCursor}`;
  await call(replay, undefined, session.token, 400);
  const lone = await page(filter);
  assert.deepEqual(
    lone.items.map((x) => x.id),
    ["v2-0"],
  );
  assert.equal(lone.nextCursor, null);
  console.log(
    "V2 passed: 141 candidates, 36 pages, cross-market fallback, fresh/expired metrics, cold start and both billing modes",
  );
}
