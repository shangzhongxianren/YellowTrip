import { processTranslations } from "../translations.ts";
import { transcode } from "../transcode.ts";
import { createApp } from "../app.ts";
import { withDatabase } from "../database.ts";
import type { Bindings } from "../http.ts";

export default Object.assign(createApp().route("/", transcode), {
  async scheduled(_event: unknown, env: Bindings) {
    if (!env.HYPERDRIVE) throw Error("Missing database binding");
    await withDatabase(env.HYPERDRIVE.connectionString, async (sql) => {
      await sql`select trip.settle()`;
    });
    await processTranslations(env.HYPERDRIVE.connectionString, env.AI);
  },
});
