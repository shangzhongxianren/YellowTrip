import { randomBytes } from "node:crypto";
import { ApiFailure, dbUrl, type Ctx } from "./http.ts";
import { withDatabase } from "./database.ts";

const chunkSize = 4 * 1024 * 1024;
export async function sealSource(
  file: Blob,
  id: string,
  write: (key: string, data: ArrayBuffer) => Promise<void>,
) {
  const raw = randomBytes(32);
  const key = await crypto.subtle.importKey(
    "raw",
    new Uint8Array(raw),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const chunks = Math.ceil(file.size / chunkSize);
  for (let i = 0; i < chunks; i++) {
    const part = await file
      .slice(i * chunkSize, (i + 1) * chunkSize)
      .arrayBuffer();
    const iv = new Uint8Array(12);
    iv[11] = i;
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      part,
    );
    await write("sealed/" + id + "/" + i, data);
  }
  return { chunks, secret: raw.toString("hex") };
}

export async function uploadVideo(
  c: Ctx,
  admin: string,
  file: File,
  ms: number,
  poster: File | null,
  value: FormDataEntryValue | null,
) {
  const mark = value ?? "";
  if (typeof mark !== "string" || !/^[\p{L}\p{N} ._@©-]{0,32}$/u.test(mark))
    throw new ApiFailure(400, "MEDIA");
  const bucket = c.env.MEDIA!;
  const id = crypto.randomUUID();
  const url = c.env.MEDIA_CDN + "/trip-media/" + id + ".m3u8";
  const stored: string[] = [];
  try {
    const { chunks, secret } = await sealSource(file, id, async (key, data) => {
      await bucket.put(key, data, {
        httpMetadata: {
          contentType: "application/octet-stream",
          cacheControl: "private,no-store",
        },
      });
      stored.push(key);
    });
    if (poster) {
      const key = "trip-media/" + id + ".v1.poster.jpg";
      await bucket.put(key, poster.stream(), {
        httpMetadata: {
          contentType: "image/jpeg",
          cacheControl: "public,max-age=31536000,immutable",
        },
      });
      stored.push(key);
    }
    await withDatabase(dbUrl(c), (sql) =>
      sql.begin(async (tx) => {
        await tx`insert into trip.media(url,duration_ms,operator) values(${url},${ms},${admin})`;
        await tx`insert into trip.video_jobs(id,url,source_key,chunks,watermark,ticket_secret) values(${id},${url},${secret},${chunks},${mark.trim()},${randomBytes(32).toString("hex")})`;
      }),
    );
  } catch {
    await Promise.allSettled(stored.map((key) => bucket.delete(key)));
    throw new ApiFailure(503, "STORAGE");
  }
  return c.json({ url, durationMs: ms });
}
