import { uploadVideo } from "./videoUpload.ts";
import { ApiFailure, dbUrl, type Ctx } from "./http.ts";
import { withDatabase } from "./database.ts";

const invalid = () => new ApiFailure(400, "MEDIA");
const type = (v: DataView, i: number) =>
  String.fromCharCode(...new Uint8Array(v.buffer, i, 4));
// MP4 may put moov after the whole video. Skip payloads by offset instead
// of materializing a second copy of the multipart file in the Worker.
export interface MediaReader {
  size: number;
  slice(start: number, end: number): MediaReader;
  arrayBuffer(): Promise<ArrayBuffer>;
}
async function box(file: MediaReader, name: string) {
  let offset = 0;
  for (let count = 0; count < 1024 && offset + 8 <= file.size; count++) {
    const header = new DataView(
      await file.slice(offset, offset + 16).arrayBuffer(),
    );
    const n = header.getUint32(0);
    const prefix = n === 1 ? 16 : 8;
    if (header.byteLength < prefix) throw invalid();
    const size =
      n === 1 ? Number(header.getBigUint64(8)) : n || file.size - offset;
    if (size < prefix || size > file.size - offset) throw invalid();
    if (type(header, 4) === name)
      return file.slice(offset + prefix, offset + size);
    offset += size;
  }
  throw invalid();
}

export async function duration(file: MediaReader) {
  const head = await box(await box(file, "moov"), "mvhd");
  const v = new DataView(await head.slice(0, 32).arrayBuffer());
  if (v.byteLength < 20) throw invalid();
  const version = v.getUint8(0);
  if (version > 1 || (version === 1 && v.byteLength < 32)) throw invalid();
  const scale = v.getUint32(version === 1 ? 20 : 12);
  const units = version === 1 ? v.getBigUint64(24) : BigInt(v.getUint32(16));
  if (!scale || units === 0n || units * 1000n > 2147483647n * BigInt(scale))
    throw invalid();
  return Number((units * 1000n + BigInt(scale) - 1n) / BigInt(scale));
}
export async function upload(
  c: Ctx,
  adminId: string,
  shopId?: string,
  review = false,
) {
  if (
    Number(c.req.header("content-length") ?? 0) > (review ? 5244928 : 53479424)
  )
    throw invalid();
  const form = await c.req.formData().catch(() => {
    throw invalid();
  });
  const file = form.get("file"),
    poster = form.get("poster");
  if (
    !file ||
    typeof file === "string" ||
    file.size > 52428800 ||
    file.size < 16
  )
    throw invalid();
  const view = new DataView(await file.slice(0, 16).arrayBuffer());
  const ext =
    view.getUint16(0) === 0xffd8
      ? "jpg"
      : view.getUint32(0) === 0x89504e47
        ? "png"
        : type(view, 0) === "RIFF" && type(view, 8) === "WEBP"
          ? "webp"
          : type(view, 4) === "ftyp"
            ? "mp4"
            : "";
  if (!ext || ((shopId || review) && (ext === "mp4" || file.size > 5242880)))
    throw invalid();
  if (
    poster !== null &&
    (ext !== "mp4" ||
      typeof poster === "string" ||
      poster.size < 16 ||
      poster.size > 1048576 ||
      new DataView(await poster.slice(0, 2).arrayBuffer()).getUint16(0) !==
        0xffd8)
  )
    throw invalid();
  const ms = ext === "mp4" ? await duration(file) : undefined;
  const bucket = c.env.MEDIA,
    origin = c.env.MEDIA_CDN;
  if (!bucket || !origin || !/^https:\/\/[a-z0-9.-]+$/.test(origin))
    throw new ApiFailure(503, "STORAGE");
  if (ext === "mp4")
    return uploadVideo(
      c,
      adminId,
      file,
      ms!,
      poster as File | null,
      form.get("watermark"),
    );
  const key = "trip-media/" + crypto.randomUUID() + "." + ext;
  const url = origin + "/" + key;
  const contentType = "image/" + (ext === "jpg" ? "jpeg" : ext);
  try {
    await bucket.put(key, file.stream(), {
      httpMetadata: {
        contentType,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });
  } catch {
    throw new ApiFailure(503, "STORAGE");
  }
  try {
    await withDatabase(dbUrl(c), async (sql) => {
      await sql`insert into trip.media(url,duration_ms,operator,shop_id) values(${url},${ms ?? null},${adminId},${shopId ?? null})`;
    });
  } catch (error) {
    await bucket.delete(key).catch(() => {});
    throw error;
  }
  return c.json({ url, durationMs: ms });
}
