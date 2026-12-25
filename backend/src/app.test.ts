import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "@yellow-trip/contract/schemas";
import worker from "./entries/workers.ts";
import { createApp } from "./app.ts";

const env = {
  SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};

test("ready probes only the fixed Supabase RPC", async () => {
  const app = createApp(async (url, options) => {
    assert.equal(url, env.SUPABASE_URL + "/rest/v1/rpc/yellow_trip_ready_v1");
    assert.equal(options?.method, "POST");
    assert.equal(options?.redirect, "manual");
    const headers = new Headers(options?.headers);
    assert.equal(headers.get("apikey"), env.SUPABASE_PUBLISHABLE_KEY);
    assert.equal(headers.has("authorization"), false);
    return Response.json(true);
  });
  const res = await app.request(
    "/ready",
    { headers: { authorization: "private" } },
    env,
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("readiness fails closed and does not expose upstream errors", async () => {
  for (const request of [
    async () => Response.json(false),
    async () => Response.redirect("https://example.org/"),
    async () => new Response("sensitive", { status: 403 }),
    async () => {
      throw Error("sensitive");
    },
    async () => Response.json({ ok: true }),
  ]) {
    const res = await createApp(request).request("/ready", {}, env);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false });
  }
});

test("missing configuration and unexpected hosts make no requests", async () => {
  let calls = 0;
  const app = createApp(async () => {
    calls++;
    return Response.json(true);
  });
  for (const bindings of [
    {},
    { ...env, SUPABASE_URL: env.SUPABASE_URL + ".example.org" },
  ]) {
    assert.equal((await app.request("/ready", {}, bindings)).status, 503);
  }
  assert.equal(calls, 0);
});

test("Worker health check", async () => {
  const res = await worker.request("/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test("unknown routes follow the shared contract", async () => {
  const res = await worker.request("/api/v1/missing");
  assert.equal(res.status, 404);
  assert.equal(ApiError.parse(await res.json()).code, "NOT_FOUND");
});
