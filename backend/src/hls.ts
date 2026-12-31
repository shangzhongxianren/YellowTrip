import { createHmac, timingSafeEqual } from "node:crypto";
import { Buffer } from "node:buffer";
import { Hono } from "hono";
import * as S from "@yellow-trip/contract/schemas";
import { actor } from "./auth.ts";
import { body, dbUrl, forbidden, route, type Bindings } from "./http.ts";
import { withDatabase, uuidParam } from "./database.ts";

const tiers = ["low", "high", "fhd", "qhd"] as const;
type Tier = (typeof tiers)[number];
type Variant = {
  key: string;
  durations: number[];
  width?: number;
  height?: number;
  bandwidth?: number;
  average?: number;
};
type Renditions = { prefix: string; low: Variant } & Partial<
  Record<Tier, Variant>
>;
type Video = { id: string; ticket_secret: string; renditions: Renditions };

export function master(r: Renditions) {
  const lines = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-INDEPENDENT-SEGMENTS"];
  // Keep old signed qhd URLs playable, but offer at most 1080p to ABR.
  for (const tier of tiers) {
    if (tier === "qhd") continue;
    const v = r[tier];
    if (!v) continue;
    // Existing two-tier jobs were stored without dimensions or bandwidth.
    const bandwidth = v.bandwidth ?? (tier === "low" ? 720000 : 2500000);
    const average = v.average ? ",AVERAGE-BANDWIDTH=" + v.average : "";
    const size =
      v.width && v.height ? ",RESOLUTION=" + v.width + "x" + v.height : "";
    lines.push(
      "#EXT-X-STREAM-INF:BANDWIDTH=" +
        Math.max(bandwidth, v.average ?? 0) +
        average +
        size,
      tier + ".m3u8",
    );
  }
  return [...lines, ""].join("\n");
}

export function spliceAt(durations: number[], seconds: number) {
  let t = 0;
  for (let i = 0; i < durations.length - 1; i++) {
    t += durations[i];
    if (t >= seconds) return i + 1;
  }
  return 0;
}
export function playlist(
  cdn: string,
  tier: Tier,
  main: Renditions,
  ad?: Renditions,
  cut = 0,
) {
  const lines = [
    "#EXTM3U",
    "#EXT-X-VERSION:3",
    "#EXT-X-PLAYLIST-TYPE:VOD",
    "#EXT-X-TARGETDURATION:4",
    "#EXT-X-MEDIA-SEQUENCE:0",
  ];
  const film = main[tier];
  if (!film) throw forbidden();
  // Mid-rolls can be older or lower resolution than the main film.
  const spotTier =
    tiers
      .slice(0, tiers.indexOf(tier) + 1)
      .reverse()
      .find((t) => ad?.[t]) ?? "low";
  function segment(v: Renditions, i: number, kind: string, track: Tier) {
    // Explicit original IVs survive insertion and the return to the main track.
    lines.push(
      '#EXT-X-KEY:METHOD=AES-128,URI="' +
        kind +
        "-" +
        track +
        '.key",IV=0x' +
        i.toString(16).padStart(32, "0"),
      "#EXTINF:" + v[track]!.durations[i].toFixed(6) + ",",
      cut === -1
        ? "preview-" + track + "-" + i + ".ts"
        : cdn + "/" + v.prefix + "/" + track + "/" + i + ".ts",
    );
  }
  film.durations.forEach((_, i) => {
    if (ad && cut > 0 && i === cut) {
      lines.push("#EXT-X-DISCONTINUITY");
      ad[spotTier]!.durations.forEach((_, j) => segment(ad, j, "ad", spotTier));
      lines.push("#EXT-X-DISCONTINUITY");
    }
    segment(main, i, "main", tier);
  });
  return [...lines, "#EXT-X-ENDLIST", ""].join("\n");
}
export function sign(secret: string, value: string) {
  return createHmac("sha256", secret).update(value).digest("base64url");
}
export function verified(secret: string, value: string, signature: string) {
  const expected = Buffer.from(sign(secret, value)),
    actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

export const streams = new Hono<{ Bindings: Bindings }>();
streams.post(route("/api/v1/playback"), async (c) => {
  const { url, launch } = await body(c, S.PlaybackInput);
  if (!launch) await actor(c);
  return withDatabase(dbUrl(c), async (sql) => {
    const [main] = await sql<
      Video[]
    >`select id,ticket_secret,renditions from trip.video_jobs j where url=${url} and status='ready' and
 ${launch ? sql`exists(select 1 from trip.launch_ad a join trip.shops s on s.id=a.shop_id where a.media_url=j.url and a.enabled and s.active)` : sql`exists(select 1 from trip.articles a where a.published_at<=now() and a.blocks @> jsonb_build_array(jsonb_build_object('type','video','value',j.url)))`}`;
    if (!main) throw forbidden();
    const [ad] = launch
      ? []
      : await sql<
          (Video & { seconds: number })[]
        >`select j.id,j.renditions,m.seconds from trip.midroll m join trip.video_jobs j on j.url=any(m.urls)
 where m.enabled and j.status='ready' and j.id<>${main.id} order by random() limit 1`;
    const d = main.renditions.low.durations;
    const cut = ad ? spliceAt(d, ad.seconds) : 0;
    const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
    const at = cut ? sum(d.slice(0, cut)) : 0;
    const length = cut ? sum(ad.renditions.low.durations) : 0;
    const data = [
      main.id,
      cut ? ad.id : "none",
      cut,
      Date.now() + Math.max(1800000, Math.ceil((sum(d) + length + 600) * 1000)),
    ].join(".");
    return c.json({
      path:
        "/api/v1/hls/" +
        data +
        "." +
        sign(main.ticket_secret, data) +
        "/master.m3u8",
      at,
      length,
    });
  });
});
streams.get("/api/v1/hls/:ticket/:file", async (c) => {
  const ticket = c.req.param("ticket"),
    file = c.req.param("file");
  const [id, adId, index, expiry, signature] = ticket.split(".");
  if (
    ticket.split(".").length !== 5 ||
    !uuidParam(id) ||
    !(Number(expiry) > Date.now()) ||
    !c.env.MEDIA_CDN
  )
    throw forbidden();
  const cdn = c.env.MEDIA_CDN;
  return withDatabase(dbUrl(c), async (sql) => {
    const [main] = await sql<
      Video[]
    >`select ticket_secret,renditions from trip.video_jobs where id=${id} and status='ready'`;
    if (
      !main ||
      !verified(
        main.ticket_secret,
        [id, adId, index, expiry].join("."),
        signature,
      )
    )
      throw forbidden();
    const manifest = (text: string) =>
      new Response(text, {
        headers: {
          "Content-Type": "application/vnd.apple.mpegurl",
          "Cache-Control": "private,no-store",
        },
      });
    if (file === "master.m3u8") return manifest(master(main.renditions));
    const [ad] =
      adId === "none"
        ? []
        : await sql<
            Video[]
          >`select renditions from trip.video_jobs where id=${adId} and status='ready'`;
    const tier = tiers.find((t) => file === t + ".m3u8");
    if (tier && main.renditions[tier])
      return manifest(
        playlist(cdn, tier, main.renditions, ad?.renditions, Number(index)),
      );
    // Signed editor previews stay on the API origin so canvas capture also
    // works with CDN buckets that don't allow cross-origin browser reads.
    if (index === "-1" && adId === "none") {
      const segment = /^preview-(low|high|fhd)-(\d+)\.ts$/.exec(file);
      if (segment) {
        const track = segment[1] as Tier;
        const seq = Number(segment[2]);
        if (!main.renditions[track]?.durations[seq]) throw forbidden();
        const object = await c.env.MEDIA?.get(
          main.renditions.prefix + "/" + track + "/" + seq + ".ts",
        );
        if (!object) throw forbidden();
        return new Response(await object.arrayBuffer(), {
          headers: {
            "Content-Type": "video/mp2t",
            "Cache-Control": "private,no-store",
          },
        });
      }
    }
    const match = /^(main|ad)-(high|low|fhd|qhd)\.key$/.exec(file);
    const track = match?.[1] === "main" ? main : ad;
    if (!match || !track) throw forbidden();
    const key = track.renditions[match[2] as Tier]?.key;
    if (!key) throw forbidden();
    return new Response(new Uint8Array(Buffer.from(key, "hex")), {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "private,no-store",
      },
    });
  });
});
