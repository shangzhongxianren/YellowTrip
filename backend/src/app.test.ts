import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "@yellow-trip/contract/schemas";
import worker from "./entries/workers.ts";
import { createApp } from "./app.ts";

const env = { HYPERDRIVE: { connectionString: "postgres://test" } };

test("Worker readiness requires the Hyperdrive binding", async () => {
  let calls = 0;
  const app = createApp(async (connection) => {
    calls++;
    assert.equal(connection, env.HYPERDRIVE.connectionString);
    return true;
  });
  assert.equal((await app.request("/ready")).status, 503);
  const res = await app.request("/ready", {}, env);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(calls, 1);
});

test("database failures produce 503 without disclosing credentials", async () => {
  for (const probe of [
    async () => false,
    async () => {
      throw Error("sensitive");
    },
  ]) {
    const res = await createApp(probe).request("/ready", {}, env);
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), { ok: false });
  }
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
