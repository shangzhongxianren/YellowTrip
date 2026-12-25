import { Hono } from "hono";
import { ApiError } from "@yellow-trip/contract/schemas";
import { databaseReady, type DatabaseEnv } from "./supabase.ts";

export function createApp(request = fetch) {
  const app = new Hono<{ Bindings: DatabaseEnv }>();
  app.get("/health", (c) => c.json({ ok: true }));
  app.get("/ready", async (c) => {
    const ok = await databaseReady(c.env ?? {}, request);
    c.header("Cache-Control", "no-store");
    return c.json({ ok }, ok ? 200 : 503);
  });
  app.notFound((c) =>
    c.json(
      ApiError.parse({
        code: "NOT_FOUND",
        message: "Route not found",
        requestId: crypto.randomUUID(),
      }),
      404,
    ),
  );
  return app;
}
