import postgres from "postgres";
import assert from "node:assert/strict";
import { rankedFeed } from "../src/rankedFeed.ts";

// Only the disposable triptest container launched by integration.sh.
const port = Number(process.env.TRIP_TEST_PORT);
assert.ok(port && process.env.POSTGRES_PASSWORD);
const plans = new Map();
const sql = postgres({
  host: "127.0.0.1",
  port,
  user: "postgres",
  password: process.env.POSTGRES_PASSWORD,
  database: "triptest",
  max: 1,
  prepare: false,
  fetch_types: false,
  debug: (_, s, p) => {
    if (s.startsWith("explain")) return;
    for (const label of ["feed_v2_candidates", "trip.feed_cards"])
      if (s.includes(label)) plans.set(label, [s, p]);
  },
});
try {
  await sql`reset role`;
  await sql`insert into trip.profiles(id,nickname) values('10000000-0000-4000-8000-000000000002','Benchmark') on conflict do nothing`;
  await sql`insert into trip.articles(id,title,region_id,place,blocks,published_at,weight,lat,lng) select 'bench-'||i,'Test','sz','test',jsonb_build_array(jsonb_build_object('type','text','value',repeat('x',2000))),now()-i*interval '1 minute',i%1000,22+i%50,114+i%50 from generate_series(1,5000) i`;

  await sql`insert into trip.interactions(post_id,user_id,liked,viewed_at) select id,'10000000-0000-4000-8000-000000000002',true,now() from trip.articles where id like 'bench-%'`;
  await sql`analyze trip.articles`;
  await sql`analyze trip.interactions`;
  await sql`set role yellow_trip_worker`;
  const q = {
    regionId: "sz",
    mode: "city",
    limit: "4",
    lat: "22.54",
    lng: "114.05",
    locale: "zh",
  };
  const start = performance.now();
  await rankedFeed(sql, q);
  console.log(
    "5000 dirty metrics first page ms",
    Math.round(performance.now() - start),
  );
  for (let i = 0; i < 11; i++) await sql`select trip.refresh_feed_metrics()`;
  await sql`reset role`;
  await sql`analyze trip.feed_metrics`;
  await sql`set role yellow_trip_worker`;
  for (const [filter, viewer] of [
    [q, undefined],
    [{ ...q, mode: "nearby" }, undefined],
    [q, "10000000-0000-4000-8000-000000000002"],
  ]) {
    const first = [],
      next = [];
    plans.clear();
    for (let i = 0; i < 21; i++) {
      let t = performance.now();
      const p = await rankedFeed(sql, filter, viewer);
      if (i) first.push(performance.now() - t);
      assert.equal(p.items.length, 4);
      if (p.nextCursor) {
        t = performance.now();
        const second = await rankedFeed(
          sql,
          {
            ...filter,
            cursor: p.nextCursor,
          },
          viewer,
        );
        if (i) next.push(performance.now() - t);
        assert.equal(
          new Set([...p.items, ...second.items].map((r) => r.id)).size,
          4 + second.items.length,
        );
      }
    }
    for (const [label, times] of Object.entries({ first, next })) {
      if (!times.length) continue;
      times.sort((a, b) => a - b);
      console.log(
        viewer ? "signed in" : filter.mode,
        label,
        "ms p50",
        times[9].toFixed(1),
        "p95",
        times[18].toFixed(1),
      );
    }
    if (viewer) continue;
    assert.equal(plans.size, 2);
    for (const [label, [s, params]] of plans) {
      const plan = (
        await sql.unsafe("explain (analyze,buffers,format text) " + s, params)
      )
        .map((x) => x["QUERY PLAN"])
        .join("\n");
      console.log(
        label,
        plan
          .split("\n")
          .filter((x) =>
            /Execution Time|Scan on articles|articles_geo|articles_pkey|Function Scan|Scan on feed_metrics|feed_public_likes/.test(
              x,
            ),
          )
          .join("\n")
          .replaceAll(/ +/g, " ")
          .slice(0, 470),
      );
      if (label === "feed_v2_candidates")
        assert.doesNotMatch(plan, /Function Scan on live_metrics.*actual time/);
    }
  }
} finally {
  await sql.end();
}
