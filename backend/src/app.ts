import { Hono } from "hono";
import { ApiError } from "@yellow-trip/contract/schemas";
import { checkPool } from "./database.ts";

type WorkerBindings = {
  HYPERDRIVE?: { connectionString: string };
};

export function createApp(probe = checkPool) {
  const app = new Hono<{ Bindings: WorkerBindings }>();
  app.get("/health", (c) => c.json({ ok: true }));
  app.get("/ready", async (c) => {
    const connection = c.env?.HYPERDRIVE?.connectionString;
    const ok = connection ? await probe(connection).catch(() => false) : false;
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
