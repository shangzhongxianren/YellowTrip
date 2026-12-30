import type { Bindings } from "./http.ts";

export function bannerSize(bytes: ArrayBuffer) {
  const v = new DataView(bytes);
  if (
    v.byteLength < 16 ||
    v.byteLength > 5 * 1024 ** 2 ||
    v.getUint16(0) !== 0xffd8 ||
    v.getUint16(v.byteLength - 2) !== 0xffd9
  )
    return false;
  // Read the baseline or progressive JPEG frame, skipping metadata blocks.
  let i = 2;
  while (i + 4 <= v.byteLength && v.getUint8(i) === 255) {
    const marker = v.getUint8(i + 1),
      length = v.getUint16(i + 2);
    if (length < 2 || i + 2 + length > v.byteLength || marker === 0xda)
      return false;
    if (marker === 0xc0 || marker === 0xc2)
      return (
        length >= 11 &&
        v.getUint16(i + 5) === 360 &&
        v.getUint16(i + 7) === 1200
      );
    i += length + 2;
  }
  return false;
}

export async function validBanner(env: Bindings, url: string) {
  const prefix = env.MEDIA_CDN + "/";
  if (!env.MEDIA_CDN || !url.startsWith(prefix)) return false;
  const key = url.slice(prefix.length);
  if (!/^trip-media\/[0-9a-f-]{36}\.jpg$/.test(key)) return false;
  const object = await env.MEDIA?.get(key);
  return !!object && bannerSize(await object.arrayBuffer());
}
