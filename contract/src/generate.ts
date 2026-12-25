import { OpenAPIHono } from "@hono/zod-openapi";
import { mkdirSync, writeFileSync } from "node:fs";
import { routes } from "./routes";
const api = new OpenAPIHono();
for (const route of routes)
  api.openAPIRegistry.registerPath({
    ...route,
    operationId:
      route.method +
      "_" +
      route.path
        .slice(8)
        .replace(/[{}]/g, "")
        .replace(/[^a-zA-Z0-9]/g, "_"),
  });
const doc = api.getOpenAPI31Document({
  openapi: "3.1.0",
  info: { version: "1.0.0", title: "Yellow Trip" },
});
mkdirSync("generated", { recursive: true });
writeFileSync("generated/openapi.json", JSON.stringify(doc, null, 2) + "\n");
