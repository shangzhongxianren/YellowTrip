// Run once in dev. A subsequent deployment uses the stored binding ID only.
const env = process.env;
const name = "yellow-trip-api-dev";
const project = /^https:\/\/([a-z0-9]{20})\.supabase\.co$/.exec(
  env.SUPABASE_URL,
)?.[1];
if (!project || !env.CF_HYPERDRIVE_TOKEN || !env.HYPERDRIVE_DB_PASSWORD)
  throw Error("Incomplete Hyperdrive configuration");
const endpoint = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/hyperdrive/configs`;
const origin = {
  host: `db.${project}.supabase.co`,
  scheme: "postgres",
  port: 5432,
  user: "yellow_trip_worker",
  database: "postgres",
};
async function cloudflare(body) {
  const response = await fetch(endpoint, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + env.CF_HYPERDRIVE_TOKEN,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(60000),
  });
  const data = await response.json();
  if (!response.ok || !data.success)
    throw Error(
      "Hyperdrive HTTP " +
        response.status +
        ": " +
        data.errors?.map((e) => e.code + " " + e.message).join(", "),
    );
  return data.result;
}
const existing = (await cloudflare()).find((item) => item.name === name);
const config =
  existing ??
  (await cloudflare({
    name,
    origin: { ...origin, password: env.HYPERDRIVE_DB_PASSWORD },
    caching: { disabled: true },
    origin_connection_limit: 10,
  }));
if (
  !config.caching?.disabled ||
  Object.entries(origin).some(([k, v]) => config.origin[k] !== v)
)
  throw Error("Unexpected Hyperdrive origin or caching configuration");
console.log(
  "Hyperdrive ID:",
  config.id,
  "connection limit:",
  config.origin_connection_limit,
);
