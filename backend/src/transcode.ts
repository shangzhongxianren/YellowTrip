import { AlgorithmTypes, verifyWithJwks } from "hono/jwt";
import { Hono } from "hono";
import { withDatabase } from "./database.ts";
import { type Bindings, dbUrl } from "./http.ts";
import { duration } from "./media.ts";
const issuer = "https://token.actions.githubusercontent.com";
const repo = "shangzhongxianren/YellowTrip";
const dev = "https://media-dev.mewpupu.com";
const base = "/internal/dev/video";
export function trusted(payload: Record<string, unknown>) {
  return (
    payload.repository === repo &&
    payload.ref === "refs/heads/dev" &&
    payload.workflow_ref ===
      repo + "/.github/workflows/dev.yml@refs/heads/dev" &&
    (payload.event_name === "push" ||
      payload.event_name === "workflow_dispatch") &&
    typeof payload.exp === "number" &&
    payload.exp > Date.now() / 1000
  );
}
export const transcode = new Hono<{ Bindings: Bindings }>();
transcode.use(base + "/*", async (c, next) => {
  c.header("Cache-Control", "no-store");
  const auth = c.req.header("authorization");
  if (c.env?.MEDIA_CDN !== dev || !auth?.startsWith("Bearer "))
    return c.body(null, 403);
  const claims = await verifyWithJwks(auth.slice(7), {
    jwks_uri: issuer + "/.well-known/jwks",
    allowedAlgorithms: [AlgorithmTypes.RS256],
    verification: { iss: issuer, aud: "yellow-trip-dev-video" },
  }).catch(() => null);
  if (!claims || !trusted(claims)) return c.body(null, 403);
  await next();
});
const source = /^(?:sample|trip-media\/[a-f0-9-]{36})\.mp4$/;
transcode.get(base + "/sources", async (c) => {
  const rows = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select url from trip.media where duration_ms is not null order by created_at desc`,
  );
  return c.json([
    "sample.mp4",
    ...rows
      .filter((r) => r.url.startsWith(dev + "/"))
      .map((r) => r.url.slice(dev.length + 1))
      .filter((key) => source.test(key)),
  ]);
});
transcode.put(base + "/variant", async (c) => {
  const key = c.req.query("source") || "",
    tier = c.req.query("tier");
  if (!source.test(key) || (tier !== "mobile" && tier !== "wifi"))
    return c.body(null, 400);
  const size = Number(c.req.header("content-length"));
  if (!(size >= 16 && size <= 48 * 1024 * 1024)) return c.body(null, 413);
  const file = await c.req.blob();
  if (file.size !== size || (await file.slice(4, 8).text()) !== "ftyp")
    return c.body(null, 400);
  await duration(file);
  await c.env.MEDIA!.put(
    key.slice(0, -4) + ".v1." + tier + ".mp4",
    file.stream(),
    {
      httpMetadata: {
        contentType: "video/mp4",
        cacheControl: "public,max-age=31536000,immutable",
      },
    },
  );
  return c.body(null, 201);
});
