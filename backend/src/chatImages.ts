import { Buffer } from "node:buffer";
import { ApiFailure, type Ctx } from "./http.ts";

// Only ciphertext goes to the shared public media bucket.
export async function storePicture(c: Ctx, jpeg: string) {
  const bucket = c.env.MEDIA;
  if (!bucket) throw new ApiFailure(503, "STORAGE");
  const bytes = Buffer.from(jpeg, "base64");
  if (
    bytes.length < 8 ||
    bytes.toString("hex", 0, 3) !== "ffd8ff" ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9 ||
    bytes.toString("base64") !== jpeg
  )
    throw new ApiFailure(400, "INVALID_INPUT");
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new Uint8Array(bytes),
  );
  const object = "chat/" + crypto.randomUUID();
  await bucket.put(object, data, {
    httpMetadata: {
      contentType: "application/octet-stream",
      cacheControl: "private, no-store",
    },
  });
  return {
    object,
    key: Buffer.from(await crypto.subtle.exportKey("raw", key)).toString(
      "base64",
    ),
    iv: Buffer.from(iv).toString("base64"),
  };
}
export async function readPicture(
  c: Ctx,
  ref: Awaited<ReturnType<typeof storePicture>>,
) {
  const object = await c.env.MEDIA?.get(ref.object);
  if (!object) throw new ApiFailure(503, "STORAGE");
  const decode = (s: string) => new Uint8Array(Buffer.from(s, "base64"));
  const key = await crypto.subtle.importKey(
    "raw",
    decode(ref.key),
    "AES-GCM",
    false,
    ["decrypt"],
  );
  const bytes = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decode(ref.iv) },
    key,
    await object.arrayBuffer(),
  );
  return Buffer.from(bytes).toString("base64");
}
