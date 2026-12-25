import { test } from "node:test";
import assert from "node:assert/strict";
import type postgres from "postgres";
import { withDatabase } from "./database.ts";

test("each request releases its client even if the query fails", async () => {
  let opened = 0;
  let closed = 0;
  const connect = ((
    _: string,
    options: postgres.Options<Record<string, never>>,
  ) => {
    assert.equal(options.max, 1);
    assert.equal(options.prepare, false);
    opened++;
    return {
      end: async () => {
        closed++;
      },
    };
  }) as unknown as typeof postgres;
  assert.equal(await withDatabase("test", async () => 42, connect), 42);
  await assert.rejects(
    withDatabase(
      "test",
      async () => {
        throw Error("query failed");
      },
      connect,
    ),
    /query failed/,
  );
  assert.equal(opened, 2);
  assert.equal(closed, 2);
});
