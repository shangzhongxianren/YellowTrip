import { watchChats } from "@yellow-trip/contract/schemas";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const ci = createRequire(new URL("../ci/package.json", import.meta.url));
const { Miniflare, convertV4MiniflareOptions } = createRequire(
  ci.resolve("wrangler"),
)("miniflare");
const code = readFileSync(
  new URL(".wrangler/consult-test/workers.js", import.meta.url),
  "utf8",
);
const mf = new Miniflare(
  convertV4MiniflareOptions({
    workers: [
      {
        name: "test",
        modules: true,
        script: code,
        compatibilityFlags: ["nodejs_compat"],
        durableObjects: {
          CHAT_EVENTS: { className: "ChatEvents", useSQLite: true },
        },
        compatibilityDate: "2025-10-01",
      },
    ],
  }),
);
try {
  assert.equal((await mf.dispatchFetch("http://test/health")).status, 200);
  assert.equal(
    (await mf.dispatchFetch("http://test/issue", { method: "POST" })).status,
    404,
  );
  const ns = await mf.getDurableObjectNamespace("CHAT_EVENTS", "test");
  const stub = ns.get(ns.idFromName("chat-events-v1"));
  const post = (p, body) =>
    stub.fetch("http://test/" + p, { method: "POST", body });
  const request = (ticket) =>
    mf.dispatchFetch("http://test/api/v1/chat-events", {
      headers: {
        Upgrade: "websocket",
        "Sec-WebSocket-Protocol": "chat-" + ticket,
      },
    });
  const sockets = [];
  for (const tag of ["desk", "s:coffee", "s:other", "u:reader"]) {
    const t = await (await post("issue", tag)).text();
    const r = await request(t);
    assert.equal(r.status, 101);
    const ws = r.webSocket;
    ws.accept();
    const events = [];
    ws.addEventListener("message", (e) => events.push(e.data));
    sockets.push({ ws, events });
    assert.equal((await request(t)).status, 403);
  }
  await post("notify", JSON.stringify(["desk", "s:coffee", "u:reader"]));
  await new Promise((r) => setTimeout(r, 300));
  assert.deepEqual(
    sockets.map((x) => x.events),
    [["refresh"], ["refresh"], [], ["refresh"]],
  );
  sockets.forEach((s) => s.ws.close());
  // Exercise the actual shared client against the public upgrade route.
  const opened = Promise.withResolvers(),
    received = Promise.withResolvers();
  let refreshes = 0;
  const stop = watchChats(
    (await mf.ready).origin,
    async () => (await post("issue", "u:reader")).text(),
    () => {
      if (++refreshes === 2) received.resolve();
    },
    (live) => {
      if (live) opened.resolve();
    },
  );
  const timeout = AbortSignal.timeout(5000);
  const failure = new Promise((_, reject) =>
    timeout.addEventListener("abort", () =>
      reject(Error("Event connection timed out")),
    ),
  );
  try {
    await Promise.race([opened.promise, failure]);
    await post("notify", JSON.stringify(["u:reader"]));
    await Promise.race([received.promise, failure]);
    assert.equal(refreshes, 2);
  } finally {
    stop();
  }
  console.log("Workerd WS scopes, delivery, single-use tickets OK");
} finally {
  await mf.dispose();
}
