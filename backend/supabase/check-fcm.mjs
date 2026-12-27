import { credentials } from "../src/push.ts";
const raw = process.env.FCM_SERVICE_ACCOUNT;
if (!raw) throw Error("Missing dev FCM_SERVICE_ACCOUNT");
const project = "yellow-trip-dev-7c32b";
const account = JSON.parse(raw);
if (
  account.project_id !== project ||
  account.client_email !==
    "yellow-trip-fcm@" + project + ".iam.gserviceaccount.com"
)
  throw Error("Unexpected FCM project or account");
const auth = await credentials(raw);
const r = await fetch(auth.url, {
  method: "POST",
  headers: {
    Authorization: "Bearer " + auth.access_token,
    "Content-Type": "application/json",
  },
  signal: AbortSignal.timeout(15000),
  body: JSON.stringify({
    validate_only: true,
    message: {
      topic: "yellowtrip-dev-validation",
      notification: {
        title: "Yellow Trip",
        body: "你收到一条新的商家咨询回复",
      },
      data: {
        messageId: crypto.randomUUID(),
        kind: "chat",
        chatId: crypto.randomUUID(),
      },
      android: { ttl: "3600s", notification: { channel_id: "interactions" } },
    },
  }),
});
if (!r.ok) {
  const err = (await r.json().catch(() => ({}))).error;
  const reason =
    err?.details?.find((detail) => detail.reason)?.reason ?? err?.status;
  throw Error(
    "FCM validation HTTP " +
      r.status +
      " " +
      (/^[A-Z_]+$/.test(reason) ? reason : "UNKNOWN"),
  );
}
console.log(
  "Firebase accepted the dev chat payload in validate_only mode. No delivery requested.",
);
