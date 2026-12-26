import { timed } from "./timing.ts";
import postgres from "postgres";

// Compare UUID columns natively. Public route IDs may also contain slugs.
export function uuidParam(value: string) {
  return /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(value)
    ? value
    : null;
}

// Keep socket ownership within one request. The upstream pool reuses physical
// PostgreSQL connections across isolates and requests.
export async function withDatabase<T>(
  connectionString: string,
  run: (sql: postgres.Sql) => Promise<T>,
  connect = postgres,
) {
  return timed("db", async () => {
    const sql = connect(connectionString, {
      max: 1,
      prepare: false,
      connect_timeout: 5,
      idle_timeout: 2,
      fetch_types: false,
    });
    try {
      return await run(sql);
    } finally {
      await sql.end({ timeout: 1 });
    }
  });
}

export async function checkPool(connectionString: string) {
  return withDatabase(connectionString, async (sql) => {
    const [row] = await sql<{ ready: boolean }[]>`
      select current_user = 'yellow_trip_worker' and public.yellow_trip_ready_v1() as ready
    `;
    return row?.ready === true;
  });
}
