import assert from "node:assert/strict";
import * as S from "@yellow-trip/contract/schemas";

async function check(path, schema, status = 200, retries = 0) {
  const res = await fetch(
    "https://yellow-trip-api-dev.seasplayoffical.workers.dev/api/v1/" + path,
    {
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    },
  );
  const label = path.split("?")[0];
  // Previous Worker versions do not have chat routes. Never retry an unexpected grant.
  if (res.status === 404 && retries > 0) {
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, 5000));
    return check(path, schema, status, retries - 1);
  }
  assert.equal(res.status, status, label + " returned " + res.status);
  const result = schema.safeParse(await res.json());
  assert.ok(result.success, label + " failed contract validation");
  console.log(label, status);
  return result.data;
}
for (const path of [
  "auth/me",
  "me/chats",
  "admin/chats",
  "admin/data",
  "admin/users",
  "admin/staff",
  "admin/regions",
  "admin/activity",
]) {
  const error = await check(
    path,
    S.ApiError,
    401,
    path.endsWith("/chats") ? 6 : 0,
  );
  assert.equal(error.code, "UNAUTHORIZED");
  assert.equal(error.message, S.errors.UNAUTHORIZED[0]);
}
const regions = await check("regions", S.Regions);
assert.ok(regions.items.some((r) => r.id === "sz"));
// /ready can still be served by the previous Worker while the new build propagates.
// Retry only the old response shape. A null location is valid outside configured radii.
async function waitForGeo() {
  for (let attempt = 1; attempt <= 7; attempt++) {
    const value = await check(
      "regions?locale=en&lat=22.543&lng=114.058",
      S.Regions,
    );
    if (value.locatedId !== undefined) return value;
    if (attempt < 7) await new Promise((resolve) => setTimeout(resolve, 5000));
  }
  throw Error("Worker still returns the legacy region format after 30s");
}
const geo = await waitForGeo();
assert.ok(
  geo.locatedId === null ||
    geo.items.some((r) => r.id === geo.locatedId && r.cityId),
);
await check("home/config?regionId=sz", S.HomeConfig);
const city = "feed?mode=city&regionId=sz&limit=2";
const page = await check(city, S.Feed);
if (page.nextCursor) {
  const next = await check(
    city + "&cursor=" + encodeURIComponent(page.nextCursor),
    S.Feed,
  );
  assert.ok(
    next.items.every((item) => !page.items.some((p) => p.id === item.id)),
  );
}
const nearby = await check(
  "feed?mode=nearby&regionId=sz&lat=22.54&lng=113.93",
  S.Feed,
);
assert.ok(
  nearby.items.every(
    (item) => item.distanceM !== null && item.distanceM <= 20000,
  ),
);
await check("feed?mode=nearby&regionId=sz", S.ApiError, 400);
