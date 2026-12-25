export type DatabaseEnv = {
  SUPABASE_URL?: string;
  SUPABASE_PUBLISHABLE_KEY?: string;
};

// Use a fixed RPC and a public client role. Never forward incoming headers or
// database credentials. A successful response requires PostGIS to be installed.
export async function databaseReady(env: DatabaseEnv, request = fetch) {
  const url = env.SUPABASE_URL?.trim().replace(/\/$/, "");
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim();
  if (
    !url ||
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ||
    !key?.startsWith("sb_publishable_")
  )
    return false;

  try {
    const response = await request(url + "/rest/v1/rpc/yellow_trip_ready_v1", {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: "{}",
      // Workers supports manual redirects. Reject 3xx via response.ok below.
      redirect: "manual",
      signal: AbortSignal.timeout(3500),
    });
    return response.ok && (await response.json()) === true;
  } catch {
    return false;
  }
}
