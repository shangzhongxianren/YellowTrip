import { Hono } from "hono";
import { ApiError } from "@yellow-trip/contract/schemas";

export function createApp() {
  const app = new Hono();
  app.get("/health", (c) => c.json({ ok: true }));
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
