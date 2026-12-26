import { AsyncLocalStorage } from "node:async_hooks";
import type { MiddlewareHandler } from "hono";

type Phase = "db" | "auth";
const request = new AsyncLocalStorage<Record<Phase, number>>();
// Per-request aggregate wall times only. Never include URLs, SQL, or identities.
export async function timed<T>(phase: Phase, fn: () => Promise<T>) {
  const totals = request.getStore();
  if (!totals) return fn();
  const start = Date.now();
  try {
    return await fn();
  } finally {
    totals[phase] += Date.now() - start;
  }
}
export const timing: MiddlewareHandler = async (c, next) => {
  const start = Date.now();
  const totals = { auth: 0, db: 0 };
  await request.run(totals, next);
  c.header(
    "Server-Timing",
    `worker;dur=${Date.now() - start}, auth;dur=${totals.auth}, db;dur=${totals.db}`,
  );
};
