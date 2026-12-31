import { randomBytes } from "node:crypto";
import { Buffer } from "node:buffer";
import { withDatabase, uuidParam } from "./database.ts";
import { ApiFailure, dbUrl, type Ctx } from "./http.ts";
import { duration, type MediaReader } from "./media.ts";
import { sealSource } from "./videoUpload.ts";
const chunk = 4 * 1024 * 1024;
const invalid = () => new ApiFailure(400, "MEDIA");

// Only read MP4 box headers. The moov atom can be at either end or span parts.
export function partReader(
  size: number,
  load: (index: number) => Promise<ArrayBuffer>,
) {
  let cached = -1,
    data: Uint8Array;
  function range(start: number, end: number): MediaReader {
    return {
      size: end - start,
      slice: (a, b) =>
        range(Math.min(start + a, end), Math.min(start + b, end)),
      async arrayBuffer() {
        if (end - start > 32) throw invalid();
        const out = new Uint8Array(end - start);
        for (let offset = start; offset < end;) {
          const i = Math.floor(offset / chunk);
          if (i !== cached) {
            data = new Uint8Array(await load(i));
            cached = i;
          }
          const pos = offset % chunk,
            n = Math.min(end - offset, data.length - pos);
          if (n <= 0) throw invalid();
          out.set(data.subarray(pos, pos + n), offset - start);
          offset += n;
        }
        return out.buffer;
      },
    };
  }
  return range(0, size);
}

export async function uploadPart(c: Ctx, admin: string) {
  const bucket = c.env.MEDIA,
    origin = c.env.MEDIA_CDN;
  if (!bucket || !origin || !/^https:\/\/[a-z0-9.-]+$/.test(origin))
    throw new ApiFailure(503, "STORAGE");
  if (Number(c.req.header("content-length") ?? 0) > chunk + 1048576 + 65536)
    throw invalid();
  const form = await c.req.formData().catch(() => {
    throw invalid();
  });
  const file = form.get("file"),
    mark = form.get("watermark") ?? "";
  const index = Number(form.get("index") ?? -1),
    total = Number(form.get("total"));
  if (
    !Number.isInteger(total) ||
    total < 2 ||
    total > (10 * 1024 ** 3) / chunk ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= total ||
    !file ||
    typeof file === "string" ||
    !file.size ||
    file.size > chunk ||
    (index < total - 1 && file.size !== chunk) ||
    typeof mark !== "string" ||
    !/^[\p{L}\p{N} ._@©-]{0,32}$/u.test(mark)
  )
    throw invalid();
  const poster = form.get("poster");
  if (
    poster !== null &&
    (index !== total - 1 ||
      typeof poster === "string" ||
      poster.size < 16 ||
      poster.size > 1048576 ||
      new DataView(await poster.slice(0, 2).arrayBuffer()).getUint16(0) !==
        0xffd8)
  )
    throw invalid();
  if (!index && (await file.slice(4, 8).text()) !== "ftyp") throw invalid();
  const id = index ? uuidParam(String(form.get("id"))) : crypto.randomUUID();
  if (!id) throw invalid();
  const url = origin + "/trip-media/" + id + ".m3u8";
  const path = (i: number) => "sealed/" + id + "/" + i;
  const media = await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      if (!index)
        await tx`insert into trip.video_uploads(id,owner_id,total) values(${id},${admin},${total})`;
      const [row] =
        await tx`select id from trip.video_uploads where id=${id} and owner_id=${admin} and total=${total} and expires_at>now() ${index === total - 1 ? tx`for update` : tx`for key share`}`;
      if (!row) {
        if (index === total - 1) {
          const [published] =
            await tx`select duration_ms from trip.media where url=${url} and operator=${admin}`;
          if (published) return { url, durationMs: published.duration_ms };
        }
        throw invalid();
      }
      // Reserve this index before writing. A duplicate waits for the original
      // transaction and can never overwrite bytes with a different key.
      let encrypted!: ArrayBuffer;
      const { secret } = await sealSource(file, id, async (_, bytes) => {
        encrypted = bytes;
      });
      const inserted =
        await tx`insert into trip.video_parts(upload_id,part_no,secret)
        values(${id},${index},${secret}) on conflict do nothing returning part_no`;
      if (inserted.length)
        await bucket.put(path(index), encrypted, {
          httpMetadata: {
            contentType: "application/octet-stream",
            cacheControl: "private,no-store",
          },
        });
      if (index !== total - 1) return null;
      const parts =
        await tx`select part_no,secret from trip.video_parts where upload_id=${id} order by part_no`;
      if (parts.length !== total || parts.some((p, i) => p.part_no !== i))
        throw invalid();
      const keys = parts.map((p) => p.secret);
      const ms = await duration(
        partReader(index * chunk + file.size, async (i) => {
          const part = await bucket.get(path(i));
          if (!part) throw invalid();
          const key = await crypto.subtle.importKey(
            "raw",
            new Uint8Array(Buffer.from(keys[i], "hex")),
            "AES-GCM",
            false,
            ["decrypt"],
          );
          return crypto.subtle.decrypt(
            { name: "AES-GCM", iv: new Uint8Array(12) },
            key,
            await part.arrayBuffer(),
          );
        }),
      );
      if (poster)
        await bucket.put(
          "trip-media/" + id + ".v1.poster.jpg",
          poster.stream(),
          {
            httpMetadata: {
              contentType: "image/jpeg",
              cacheControl: "public,max-age=31536000,immutable",
            },
          },
        );
      await tx`insert into trip.media(url,duration_ms,operator) values(${url},${ms},${admin})`;
      await tx`insert into trip.video_jobs(id,url,source_key,chunks,watermark,ticket_secret) values(${id},${url},${JSON.stringify(keys)},${total},${mark.trim()},${randomBytes(32).toString("hex")})`;
      await tx`delete from trip.video_uploads where id=${id}`;
      return { url, durationMs: ms };
    }),
  );
  return c.json({ id, media: media ?? undefined });
}
