import { DurableObject } from "cloudflare:workers";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const variants = ["poster.jpg", "mobile.mp4", "wifi.mp4"];
const output = (key, name) => key.slice(0, -4) + ".v1." + name;
export default {
  async scheduled(_, env) {
    await env.ENCODER.getByName("dev").tick();
  },
};
export class VideoProcessor extends DurableObject {
  busy = false;
  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const bucket = this.env.MEDIA,
        storage = this.ctx.storage;
      const cursor = await storage.get("cursor");
      const page = await bucket.list({
        prefix: "trip-media/",
        limit: 100,
        cursor,
      });
      const keys = page.objects
        .map((o) => o.key)
        .filter((k) => /^trip-media\/[a-f0-9-]{36}\.mp4$/.test(k));
      if (!cursor) keys.unshift("sample.mp4");
      for (const key of keys) {
        const failure = await storage.get(key);
        if (failure?.retryAt > Date.now()) continue;
        const missing = [];
        for (const name of variants)
          if (!(await bucket.head(output(key, name)))) missing.push(name);
        if (!missing.length) continue;
        const file = await bucket.get(key);
        if (!file) continue;
        try {
          await this.process(file, missing);
          await storage.delete(key);
        } catch (error) {
          const attempts = (failure?.attempts ?? 0) + 1;
          await storage.put(key, {
            attempts,
            retryAt:
              attempts >= 3
                ? Number.MAX_SAFE_INTEGER
                : Date.now() + attempts * 600000,
          });
          console.error("Video task failed", key, attempts, String(error));
        } finally {
          if (this.ctx.container.running) await this.ctx.container.destroy();
        }
        return;
      }
      if (page.truncated) await storage.put("cursor", page.cursor);
      else if (cursor) await storage.delete("cursor");
    } finally {
      this.busy = false;
    }
  }
  async process(file, missing) {
    const container = this.ctx.container;
    if (container.running) await container.destroy();
    container.start({ enableInternet: false });
    const port = container.getTcpPort(8080);
    const call = (path, init) => port.fetch("http://encoder/" + path, init);
    for (let n = 0; n < 60; n++) {
      if ((await call("ready").catch(() => null))?.ok) break;
      if (n === 59) throw Error("Container startup timeout");
      await wait(500);
    }
    const input = await call("source", { method: "PUT", body: file.body });
    if (!input.ok) throw Error("Source upload " + input.status);
    for (const name of missing) {
      if ((await call(name, { method: "POST" })).status !== 202)
        throw Error("Encoder rejected " + name);
      let response;
      do {
        await wait(2000);
        response = await call(name);
      } while (response.status === 202);
      const size = Number(response.headers.get("content-length"));
      if (response.status !== 200 || !(size >= 16 && size <= 52428800))
        throw Error("Invalid output " + name + " " + response.status);
      await this.env.MEDIA.put(output(file.key, name), response.body, {
        httpMetadata: {
          contentType: name.endsWith(".jpg") ? "image/jpeg" : "video/mp4",
          cacheControl: "public,max-age=31536000,immutable",
        },
      });
    }
  }
}
