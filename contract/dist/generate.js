"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const zod_openapi_1 = require("@hono/zod-openapi");
const node_fs_1 = require("node:fs");
const routes_1 = require("./routes");
const api = new zod_openapi_1.OpenAPIHono();
for (const route of routes_1.routes)
    api.openAPIRegistry.registerPath({
        ...route,
        operationId: route.method +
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
(0, node_fs_1.mkdirSync)("generated", { recursive: true });
(0, node_fs_1.writeFileSync)("generated/openapi.json", JSON.stringify(doc, null, 2) + "\n");
