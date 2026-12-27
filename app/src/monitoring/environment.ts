// An absent or misspelled environment must never inherit Sentry's production default.
export function monitoringEnvironment(
  value: string | undefined,
  debug: boolean,
) {
  if (value === "test") return "test";
  if (value === "production" && !debug) return "production";
  return undefined;
}
