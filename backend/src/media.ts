import { ApiFailure, dbUrl, type Ctx } from "./http.ts";
import { withDatabase } from "./database.ts";

const invalid = () => new ApiFailure(400, "MEDIA");
const type = (v: DataView, i: number) =>
  String.fromCharCode(...new Uint8Array(v.buffer, i, 4));
function box(v: DataView, start: number, end: number, name: string) {
  for (let i = start; i + 8 <= end;) {
    const n = v.getUint32(i),
      wide = n === 1;
    const size = wide ? Number(v.getBigUint64(i + 8)) : n || end - i;
    const from = i + (wide ? 16 : 8),
      to = i + size;
    if (to < from || to > end) throw invalid();
    if (type(v, i + 4) === name) return { from, to };
    i = to;
  }
  throw invalid();
}
export function duration(v: DataView) {
  try {
    const movie = box(v, 0, v.byteLength, "moov");
    const head = box(v, movie.from, movie.to, "mvhd"),
      version = v.getUint8(head.from);
    const pos = head.from + (version === 1 ? 20 : 12);
    if (version > 1 || pos + (version ? 12 : 8) > head.to) throw invalid();
    const scale = v.getUint32(pos);
    const units = version
      ? Number(v.getBigUint64(pos + 4))
      : v.getUint32(pos + 4);
    const ms = Math.ceil((units * 1000) / scale);
    if (!Number.isFinite(ms) || ms < 1 || ms > 900000) throw invalid();
    return ms;
  } catch {
    throw invalid();
  }
}
export async function upload(c: Ctx, adminId: string) {
  if (Number(c.req.header("content-length") ?? 0) > 52430848) throw invalid();
  const file = (
    await c.req.formData().catch(() => {
      throw invalid();
    })
  ).get("file");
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
  if (!ext) throw invalid();
  const ms =
    ext === "mp4"
      ? duration(new DataView(await file.arrayBuffer()))
      : undefined;
  const bucket = c.env.MEDIA,
    origin = c.env.MEDIA_CDN;
  if (!bucket || !origin || !/^https:\/\/[a-z0-9.-]+$/.test(origin))
    throw new ApiFailure(503, "STORAGE");
  const key = "trip-media/" + crypto.randomUUID() + "." + ext;
  const url = origin + "/" + key;
  const contentType =
    ext === "mp4" ? "video/mp4" : "image/" + (ext === "jpg" ? "jpeg" : ext);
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
      await sql`insert into trip.media(url,duration_ms,operator) values(${url},${ms ?? null},${adminId})`;
    });
  } catch (error) {
    await bucket.delete(key).catch(() => {});
    throw error;
  }
  return c.json({ url, durationMs: ms });
}
