import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

test("video uploads resume only missing parts, finalize last and isolate users", async (t) => {
  const db = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => db.set(k, v),
      getItem: (k) => db.get(k) ?? null,
    },
  });
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    cacheDir: "node_modules/.vite-video-test",
    ssr: { external: ["@yellow-trip/contract"] },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
    plugins: [
      {
        name: "movie-fixture",
        enforce: "pre",
        load(id) {
          if (id.endsWith("/src/readFile.ts"))
            return 'export async function readFile(file){return {type:"video",value:URL.createObjectURL(file),poster:new Blob(["first"]),durationMs:4000}}';
        },
      },
    ],
  });
  t.after(() => vite.close());
  const { useSession, client } = await vite.ssrLoadModule("/src/api.ts");
  const q = await vite.ssrLoadModule("/src/videoQueue.ts");
  const owner = "admin";
  const login = (userId) => {
    useSession.setState({ session: { userId } });
    q.restoreUploads(userId);
  };
  login(owner);
  const file = new File([new Uint8Array(5 * 4194304 + 17)], "test.mp4", {
    type: "video/mp4",
  });
  const id = crypto.randomUUID(),
    media = { url: "https://example.org/" + id + ".m3u8", durationMs: 4000 };
  let active = 0,
    peak = 0;
  const sent = [];
  t.mock.method(client, "POST", async (path, options) => {
    assert.equal(path, "/api/v1/admin/video-part");
    const form = options.bodySerializer();
    const i = Number(form.get("index"));
    sent.push(i);
    if (i) assert.equal(form.get("id"), id);
    peak = Math.max(peak, ++active);
    await new Promise((r) => setTimeout(r, 10));
    active--;
    if (i === 5) {
      assert.equal(active, 0);
      assert.equal(await form.get("poster").text(), "first");
      return { data: { id, media } };
    }
    return { data: { id } };
  });
  const unsubscribe = q.useUploads.subscribe(({ tasks }) => {
    if (tasks[0]?.parts.length === 1 && !tasks[0].paused) {
      unsubscribe();
      q.pause(tasks[0]);
    }
  });
  await q.startVideo(file, "", "new");
  assert.deepEqual(sent, [0]);
  login("another");
  assert.equal(q.currentTask("new"), undefined);
  login(owner);
  const task = q.currentTask("new");
  assert.equal(task.paused, true);
  assert.equal(task.remote, id);
  await q.resume(task);
  assert.equal(q.currentTask("new").needFile, true);
  await q.resume(q.currentTask("new"), file);
  assert.deepEqual(sent, [0, 1, 2, 3, 4, 5]);
  assert.equal(peak, 4);
  assert.equal(q.currentTask("new").block.value, media.url);
  q.discard(q.currentTask("new"));
  assert.equal(q.currentTask("new"), undefined);
});
