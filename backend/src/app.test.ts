import { test } from "node:test";
import assert from "node:assert/strict";
import { ApiError } from "@yellow-trip/contract/schemas";
import worker from "./entries/workers.ts";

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
