import { streams } from "./hls.ts";
import { timing } from "./timing.ts";
import { bodyLimit } from "hono/body-limit";
import { Hono } from "hono";
import { ApiError } from "@yellow-trip/contract/schemas";
import { checkPool } from "./database.ts";
import { cors } from "hono/cors";
import { showcase, clearSnapshots } from "./showcase.ts";
import { social } from "./social.ts";
import { admin } from "./admin.ts";
import { feed, clearRegions } from "./feed.ts";
import { auth } from "./auth.ts";
import { ApiFailure, type Bindings } from "./http.ts";

export function createApp(probe = checkPool) {
  const app = new Hono<{ Bindings: Bindings }>();
  app.use("*", timing);
  app.use(
    "/api/*",
    cors({
      origin: "*",
      maxAge: 600,
      exposeHeaders: ["Server-Timing"],
      allowHeaders: ["Authorization", "Content-Type", "Idempotency-Key"],
      allowMethods: ["GET", "POST", "PUT", "OPTIONS", "DELETE"],
    }),
  );
  app.use(
    "/api/v1/:side/chats",
    bodyLimit({
      maxSize: 2810000,
      onError: () => {
        throw new ApiFailure(400, "INVALID_INPUT");
      },
    }),
  );
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "private, no-store");
    await next();
    if (
      c.req.method !== "GET" &&
      c.res.ok &&
      !c.req.path.endsWith("/chats") &&
      !c.req.path.endsWith("/playback")
    )
      clearSnapshots(c.env);
    if (
      c.req.method !== "GET" &&
      c.res.ok &&
      /^\/api\/v1\/admin\/(regions|languages|articles)(?:\/|$)/.test(c.req.path)
    )
      clearRegions(c.env);
  });
  app.onError((error, c) => {
    if (
      "code" in error &&
      error.code === "23505" &&
      "constraint_name" in error &&
      error.constraint_name === "profiles_nickname_unique"
    ) {
      error = new ApiFailure(409, "NICKNAME_TAKEN");
    }
    const requestId = crypto.randomUUID();
    if (!(error instanceof ApiFailure)) {
      const code = "code" in error ? String(error.code) : "";
      console.error("Unexpected request failure", {
        requestId,
        category: /^[0-9A-Z]{5}$/.test(code) ? code : "INTERNAL",
      });
    }
    const failure =
      error instanceof ApiFailure ? error : new ApiFailure(503, "UNAVAILABLE");
    return c.json(
      ApiError.parse({
        message: failure.message,
        code: failure.code,
        requestId,
      }),
      failure.status,
    );
  });
  app.route("/", auth);
  app.route("/", streams);
  app.route("/", admin);
  app.route("/", feed);
  app.route("/", social);
  app.route("/", showcase);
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
