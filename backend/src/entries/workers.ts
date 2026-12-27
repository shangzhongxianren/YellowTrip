import { channelPath } from "@yellow-trip/contract/schemas";
import { channel } from "../chatEvents.ts";
export { ChatEvents } from "../chatEvents.ts";
import { processPush } from "../push.ts";
import { processTranslations } from "../translations.ts";
import { createApp } from "../app.ts";
import { withDatabase } from "../database.ts";
import type { Bindings } from "../http.ts";

const app = createApp();
export default {
  request: app.request.bind(app),
  fetch(
    request: Request,
    env: Bindings,
    ctx?: Parameters<typeof app.fetch>[2],
  ) {
    if (
      env?.CHAT_EVENTS &&
      request.method === "GET" &&
      new URL(request.url).pathname === channelPath &&
      request.headers.get("Upgrade")?.toLowerCase() === "websocket"
    )
      return channel(env.CHAT_EVENTS).fetch(request);
    return app.fetch(request, env, ctx);
  },
  async scheduled(_event: unknown, env: Bindings) {
    if (!env.HYPERDRIVE) throw Error("Missing database binding");
    await withDatabase(env.HYPERDRIVE.connectionString, async (sql) => {
      await sql`select trip.settle()`;
      await sql`select trip.refresh_feed_metrics()`;
    });
    await Promise.all([
      processPush(env.HYPERDRIVE.connectionString, env.FCM_SERVICE_ACCOUNT),
      processTranslations(env.HYPERDRIVE.connectionString, env.AI),
    ]);
  },
};
