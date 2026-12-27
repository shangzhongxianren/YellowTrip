import * as Sentry from "@sentry/react-native";
import { monitoringEnvironment } from "./environment";
const environment = monitoringEnvironment(
  process.env.EXPO_PUBLIC_APP_ENV,
  __DEV__,
);
const dsn = environment && process.env.EXPO_PUBLIC_SENTRY_DSN?.trim();
const test = environment === "test" || __DEV__;
let videoTap: { id: string; start: number } | undefined;
export function markVideoTap(id: string) {
  videoTap = { id, start: Date.now() };
}
export function finishVideoTap(id: string) {
  if (!videoTap || videoTap.id !== id) return;
  const ms = Date.now() - videoTap.start;
  videoTap = undefined;
  if (ms < 60000) metric("Video", "tapToFirstFrame", { ms });
}
let current = "Launch";
if (dsn)
  Sentry.init({
    dsn,
    environment,
    enableNative: true,
    enableNativeCrashHandling: true,
    enableNativeFramesTracking: true,
    enableStallTracking: true,
    enableAppStartTracking: true,
    sendDefaultPii: false,
    attachScreenshot: false,
    maxBreadcrumbs: 0,
    tracePropagationTargets: [],
    tracesSampleRate: test ? 1 : 0.1,
    beforeSend(event) {
      delete event.request;
      delete event.user;
      delete event.extra;
      for (const ex of event.exception?.values ?? [])
        ex.value = ex.type || "Application error";
      delete event.message;
      return event;
    },
    beforeSendTransaction(event) {
      delete event.request;
      delete event.user;
      delete event.extra;
      for (const span of event.spans ?? [])
        if (span.op?.startsWith("http")) {
          span.data = {};
          delete span.description;
        }
      return event;
    },
  });
if (dsn && process.env.EXPO_PUBLIC_BUILD_SHA)
  Sentry.setTag("build_commit", process.env.EXPO_PUBLIC_BUILD_SHA);
export const monitored = (App: React.ComponentType<Record<string, unknown>>) =>
  dsn ? Sentry.wrap(App) : App;
export function focus(page: string) {
  current = page;
  if (dsn) Sentry.setTag("screen", page);
}
export function failure(error: unknown, kind: string, page = current) {
  if (test) console.warn("[TripError]", page, kind);
  if (dsn) Sentry.captureException(error, { tags: { screen: page, kind } });
}
export function metric(
  page: string,
  phase: string,
  values: Record<string, number>,
) {
  if (test)
    console.info("[TripPerf]", JSON.stringify({ page, phase, ...values }));
  if (dsn)
    Sentry.startInactiveSpan({
      name: page + "." + phase,
      op: "ui." + phase,
      forceTransaction: true,
      attributes: { screen: page, ...values },
    }).end();
}
