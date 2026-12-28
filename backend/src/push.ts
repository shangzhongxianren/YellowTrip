import { SignJWT, importPKCS8 } from "jose";
import { withDatabase } from "./database.ts";
import type { Bindings } from "./http.ts";
const labels = {
  chat: "你收到一条新的商家咨询回复",
  post_like: "你的文章收到了点赞",
  post_comment: "你的文章收到了新评论",
  comment_like: "你的评论收到了点赞",
  comment_reply: "你的评论收到了新回复",
};
type Job = {
  chat_id?: string;
  message_id: string;
  device_id: string;
  token: string;
  kind: keyof typeof labels;
  attempts: number;
};
const oauth = "https://oauth2.googleapis.com/token";
export async function credentials(raw: string) {
  const account = JSON.parse(raw);
  if (!/^[a-z][a-z0-9-]{4,29}$/.test(account.project_id))
    throw Error("Invalid Firebase project");
  const key = await importPKCS8(account.private_key, "RS256");
  const assertion = await new SignJWT({
    scope: "https://www.googleapis.com/auth/firebase.messaging",
  })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(account.client_email)
    .setAudience(oauth)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(key);
  const r = await fetch(oauth, {
    method: "POST",
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw Error("FCM authorization failed");
  const { access_token } = (await r.json()) as { access_token: string };
  return {
    url:
      "https://fcm.googleapis.com/v1/projects/" +
      account.project_id +
      "/messages:send",
    access_token,
  };
}
export async function deliverPush(
  job: Job,
  auth: { url: string; access_token: string },
) {
  const result = await fetch(auth.url, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + auth.access_token,
    },
    body: JSON.stringify({
      message: {
        token: job.token,
        notification: { title: "Yellow Trip", body: labels[job.kind] },
        data: {
          messageId: job.message_id,
          kind: job.kind,
          ...(job.chat_id ? { chatId: job.chat_id } : {}),
        },
        android: {
          ttl: "3600s",
          notification: { channel_id: "interactions", tag: job.message_id },
        },
      },
    }),
  });
  if (result.ok) {
    await result.body?.cancel();
    return "sent";
  }
  const body = (await result.json()) as {
    error?: { details?: { errorCode?: string }[] };
  };
  return body.error?.details?.some((d) => d.errorCode === "UNREGISTERED")
    ? "expired"
    : "retry";
}
export async function processPush(
  url: string,
  raw: Bindings["FCM_SERVICE_ACCOUNT"],
) {
  await withDatabase(url, async (sql) => {
    await sql`delete from trip.push_devices where expires_at<=now()`;
    await sql`delete from trip.push_jobs j using trip.messages m,trip.push_devices d where j.message_id=m.id and j.device_id=d.id and (m.seen or m.created_at<now()-interval '1 hour' or m.recipient<>d.owner_id or j.attempts>=5 and j.due_at<=now())`;
    if (!raw) return;
    const jobs = await sql<Job[]>`with ready as (
 select j.message_id,j.device_id,d.token,m.kind,(select chat from trip.chat_lines where id=m.chat_line) chat_id from trip.push_jobs j join trip.messages m on m.id=j.message_id join trip.push_devices d on d.id=j.device_id and d.owner_id=m.recipient join trip.profiles p on p.id=m.recipient
 where j.due_at<=now() and not m.seen and p.enabled and (p.comment_notifications or m.kind not in ('post_comment','comment_reply')) and d.expires_at>now()
 order by j.due_at limit 20 for update of j skip locked)
 update trip.push_jobs j set attempts=j.attempts+1,due_at=now()+interval '1 minute'*power(2,j.attempts)
 from ready r where j.message_id=r.message_id and j.device_id=r.device_id returning r.*,j.attempts`;
    if (!jobs.length) return;
    const auth = await credentials(raw);
    for (let i = 0; i < jobs.length; i += 5)
      await Promise.all(
        jobs.slice(i, i + 5).map(async (job) => {
          const outcome = await deliverPush(job, auth).catch(() => "retry");
          if (outcome === "expired")
            await sql`delete from trip.push_devices where id=${job.device_id} and token=${job.token}`;
          else if (outcome === "sent")
            await sql`delete from trip.push_jobs where device_id=${job.device_id} and message_id=${job.message_id}`;
          else console.warn("FCM delivery deferred", job.attempts);
        }),
      );
  });
}
