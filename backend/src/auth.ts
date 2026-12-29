import { timed } from "./timing.ts";
import { Hono } from "hono";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq } from "drizzle-orm";
import * as S from "@yellow-trip/contract/schemas";
import {
  ApiFailure,
  body,
  dbUrl,
  forbidden,
  route,
  unauthorized,
  type Bindings,
  type Ctx,
} from "./http.ts";
import { staffAccess, profiles, merchantAccess } from "./models.ts";
import { withDatabase } from "./database.ts";

const limited = () => new ApiFailure(429, "RATE_LIMIT");
const badCode = () => new ApiFailure(400, "INVALID_CODE");
const badTicket = () => new ApiFailure(401, "INVALID_TICKET");
const unavailable = () => new ApiFailure(503, "AUTH_UNAVAILABLE");
export async function digest(value: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
// Only call after Supabase has authenticated this exact token.
export function verifiedExpiry(token: string) {
  return (
    Number(
      JSON.parse(
        atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
      ).exp,
    ) * 1000
  );
}
export function bearer(c: Ctx) {
  const token = c.req.header("Authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if (!token) throw unauthorized();
  return token;
}
export async function authCall(
  env: Bindings,
  path:
    | "otp"
    | "token?grant_type=password"
    | "token?grant_type=pkce"
    | "verify"
    | "user"
    | "logout?scope=local",
  data?: unknown,
  token?: string,
) {
  const url = env?.SUPABASE_URL,
    key = env?.SUPABASE_PUBLISHABLE_KEY;
  if (
    !url ||
    !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(url) ||
    !key?.startsWith("sb_publishable_")
  )
    throw unavailable();
  const res = await fetch(url + "/auth/v1/" + path, {
    method: path === "user" ? (data ? "PUT" : "GET") : "POST",
    redirect: "manual",
    signal: AbortSignal.timeout(9000),
    headers: {
      apikey: key,
      "Content-Type": "application/json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(data),
  }).catch(() => {
    throw unavailable();
  });
  if (res.status === 429) throw limited();
  if (!res.ok) {
    if (res.status >= 500) throw unavailable();
    if (path === "verify") throw badCode();
    if (path === "token?grant_type=password")
      throw new ApiFailure(400, "PASSWORD_LOGIN");
    if (path === "user" && data) throw new ApiFailure(400, "PASSWORD_REJECTED");
    if (path.startsWith("token")) throw new ApiFailure(401, "GOOGLE");
    if (path === "user" || path.startsWith("logout")) throw unauthorized();
    throw unavailable();
  }
  return path.startsWith("logout")
    ? {}
    : ((await res.json()) as Record<string, unknown>);
}
async function subject(c: Ctx, token: string) {
  const user = await timed("auth", () =>
    authCall(c.env, "user", undefined, token),
  );
  if (typeof user.id !== "string" || !user.email_confirmed_at)
    throw unauthorized();
  return user.id;
}
const sessionPrefix = "yt1_";
function deadline(client: S.LoginSide) {
  return new Date(Date.now() + (client === "admin" ? 7 : 30) * 86400000);
}
// Only exchange a Supabase token after verification and completion of login.
async function issue(c: Ctx, id: string, jwt: string, client: S.LoginSide) {
  const payload = JSON.parse(
    atob(jwt.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
  );
  if (
    !payload.session_id ||
    payload.sub !== id ||
    verifiedExpiry(jwt) <= Date.now()
  )
    throw unauthorized();
  const token = sessionPrefix + crypto.randomUUID() + crypto.randomUUID(),
    hash = await digest(token),
    expiry = deadline(client);
  await withDatabase(dbUrl(c), (sql) =>
    sql.begin(async (tx) => {
      await tx`delete from trip.login_sessions where token_hash in (select token_hash from trip.login_sessions where expires_at<=now() order by expires_at limit 100)`;
      await tx`insert into trip.login_sessions(token_hash,user_id,auth_session,client,expires_at) values(${hash},${id},${payload.session_id},${client},${expiry})`;
      const [valid] =
        await tx`select 1 from trip.active_logins where token_hash=${hash}`;
      if (!valid) throw unauthorized();
    }),
  );
  return { token, expiresAt: expiry.getTime() };
}
async function login(c: Ctx) {
  const hash = await digest(bearer(c));
  const [row] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`select user_id,client,expires_at from trip.active_logins where token_hash=${hash}`,
  );
  if (!row) throw unauthorized();
  return {
    id: String(row.user_id),
    client: S.LoginClient.parse(row.client),
    expiresAt: row.expires_at.getTime() as number,
    hash,
  };
}
async function authenticated(c: Ctx, admin = false) {
  const token = bearer(c);
  if (!token.startsWith(sessionPrefix)) return subject(c, token);
  const current = await login(c);
  if (admin && current.client !== "admin") throw forbidden();
  return current.id;
}
export async function pushExpiry(c: Ctx) {
  return bearer(c).startsWith(sessionPrefix)
    ? (await login(c)).expiresAt
    : verifiedExpiry(bearer(c));
}
async function profile(c: Ctx, id: string) {
  return withDatabase(dbUrl(c), async (sql) => {
    const [p] = await drizzle(sql)
      .select({
        userId: profiles.id,
        nickname: profiles.nickname,
        avatar: profiles.avatar,
        avatarUrl: profiles.avatarUrl,
        shopId: merchantAccess.shopId,
        enabled: profiles.enabled,
        admin: staffAccess.enabled,
        staffName: staffAccess.name,
        role: staffAccess.role,
      })
      .from(profiles)
      .leftJoin(merchantAccess, eq(profiles.id, merchantAccess.userId))
      .leftJoin(staffAccess, eq(profiles.id, staffAccess.userId))
      .where(eq(profiles.id, id));
    if (!p) return null;
    if (!p.enabled) throw new ApiFailure(401, "BANNED");
    return {
      identity: S.Identity.parse({ ...p, admin: p.admin === true }),
      operator:
        p.admin && p.role !== "merchant"
          ? S.AdminData.shape.operator.parse({
              name: p.staffName,
              role: p.role,
            })
          : p.shopId
            ? S.AdminData.shape.operator.parse({
                name: p.staffName ?? p.nickname,
                role: "merchant",
                shopId: p.shopId,
              })
            : null,
    };
  });
}
export async function operator(c: Ctx) {
  const p = await profile(c, await authenticated(c, true));
  if (!p?.operator) throw forbidden();
  return { ...p.operator, identity: p.identity };
}
export async function actor(c: Ctx, admin = false) {
  const p = await profile(c, await authenticated(c, admin));
  if (!p || (admin && !p.identity.admin)) throw forbidden();
  return p.identity;
}
export const auth = new Hono<{ Bindings: Bindings }>();
auth.post(route("/api/v1/auth/code"), async (c) => {
  const account = await body(c, S.Destination);
  if (account.channel !== "email") throw new ApiFailure(400, "EMAIL_ONLY");
  const email = account.address.toLowerCase();
  const source = await digest(c.req.header("cf-connecting-ip") ?? "local");
  const id = crypto.randomUUID();
  await withDatabase(dbUrl(c), async (sql) => {
    await sql`delete from trip.tickets where expires_at <= now()`;
    await sql`delete from trip.email_challenges where created_at < now()-interval '10 minutes'`;
    await sql`delete from trip.send_limits where starts < now()-interval '10 minutes'`;
    const count =
      await sql`insert into trip.send_limits(source) values(${source})
 on conflict(source) do update set sends=trip.send_limits.sends+1 where trip.send_limits.sends<15 returning sends`;
    if (!count.length) throw limited();
    const sent =
      await sql`insert into trip.email_challenges(id,address) values(${id},${email})
 on conflict(address) do update set id=excluded.id,created_at=now(),attempts=0
 where trip.email_challenges.created_at<=now()-interval '60 seconds' returning id`;
    if (!sent.length) throw limited();
  });
  try {
    await authCall(c.env, "otp", { email, create_user: true });
  } catch (error) {
    await withDatabase(dbUrl(c), async (sql) => {
      await sql`delete from trip.email_challenges where id=${id}`;
    });
    throw error;
  }
  return c.json(S.Challenge.parse({ challengeId: id, retryAfter: 60 }));
});
auth.post(route("/api/v1/auth/verify"), async (c) => {
  const { challengeId, code, client } = await body(c, S.VerifyCode);
  const { response, id, token } = await verifyEmail(c, challengeId, code);
  return finish(c, response, id, token, client);
});
async function verifyEmail(c: Ctx, challengeId: string, code: string) {
  const [challenge] = await withDatabase(
    dbUrl(c),
    async (sql) => sql`
 update trip.email_challenges set attempts=attempts+1 where id::text=${challengeId}
 and created_at>now()-interval '10 minutes' and attempts<5 returning address`,
  );
  if (!challenge) throw badCode();
  const response = await authCall(c.env, "verify", {
    type: "email",
    email: challenge.address,
    token: code,
  });
  const token = response.access_token;
  const user = response.user as
    { id?: string; email?: string; email_confirmed_at?: string } | undefined;
  if (
    typeof token !== "string" ||
    !user?.id ||
    user.email?.toLowerCase() !== challenge.address ||
    !user.email_confirmed_at
  )
    throw badCode();
  const consumed = await withDatabase(
    dbUrl(c),
    async (sql) =>
      sql`delete from trip.email_challenges where id::text=${challengeId} returning id`,
  );
  if (!consumed.length) throw badCode();
  return { response, id: user.id, token, email: challenge.address as string };
}
async function passwordEmail(c: Ctx, id: string) {
  const [account] = await withDatabase(
    dbUrl(c),
    (sql) => sql`select email from trip.password_accounts where id=${id}`,
  );
  return account?.email as string | undefined;
}
auth.get(route("/api/v1/auth/password-account"), async (c) => {
  const { userId } = await actor(c);
  return c.json({ email: (await passwordEmail(c, userId)) ?? null });
});
auth.post(route("/api/v1/auth/password-login"), async (c) => {
  const input = await body(c, S.PasswordLogin);
  const email = input.email.toLowerCase();
  const ip = c.req.header("cf-connecting-ip") ?? "local";
  const source = await digest("password:" + ip);
  await withDatabase(dbUrl(c), async (sql) => {
    await sql`delete from trip.send_limits where starts < now()-interval '10 minutes'`;
    const rows =
      await sql`insert into trip.send_limits(source) values(${source})
      on conflict(source) do update set sends=trip.send_limits.sends+1 where trip.send_limits.sends<30 returning sends`;
    if (!rows.length) throw limited();
  });
  const response = await authCall(c.env, "token?grant_type=password", {
    email,
    password: input.password,
  });
  const token = response.access_token;
  const user = response.user as
    { id?: string; email?: string; email_confirmed_at?: string } | undefined;
  if (
    typeof token !== "string" ||
    !user?.id ||
    !user.email_confirmed_at ||
    user.email?.toLowerCase() !== email ||
    (await passwordEmail(c, user.id)) !== email
  )
    throw new ApiFailure(400, "PASSWORD_LOGIN");
  return finish(c, response, user.id, token, "app");
});
auth.post(route("/api/v1/auth/password-confirm"), async (c) => {
  const { challengeId, code, purpose, password } = await body(
    c,
    S.PasswordConfirmation,
  );
  const expected = purpose === "change" ? await authenticated(c) : undefined;
  const { response, id, token, email } = await verifyEmail(
    c,
    challengeId,
    code,
  );
  if (expected && id !== expected) throw forbidden();
  if ((await passwordEmail(c, id)) !== email)
    throw new ApiFailure(400, "PASSWORD_GOOGLE");
  const existing = await profile(c, id);
  if (purpose === "signup" && existing)
    throw new ApiFailure(409, "EMAIL_REGISTERED");
  if (purpose !== "signup" && !existing)
    throw new ApiFailure(400, "EMAIL_UNREGISTERED");
  const updated = await authCall(c.env, "user", { password }, token);
  if (updated.id !== id) throw unavailable();
  await withDatabase(dbUrl(c), async (sql) => {
    await sql.begin(async (tx) => {
      await tx`delete from trip.login_sessions where user_id=${id}`;
      await tx`delete from trip.push_devices where owner_id=${id}`;
      await tx`delete from trip.tickets where user_id=${id}`;
    });
  });
  return finish(c, response, id, token, "app");
});
auth.post(route("/api/v1/auth/google"), async (c) => {
  const { client, challenge } = await body(c, S.GoogleStart);
  const base = c.env?.SUPABASE_URL;
  if (!base || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(base))
    throw unavailable();
  const url = new URL("/auth/v1/authorize", base);
  url.search = new URLSearchParams({
    provider: "google",
    code_challenge: challenge,
    code_challenge_method: "s256",
    redirect_to:
      client === "admin"
        ? "https://yellow-trip-admin-dev.pages.dev/"
        : "yellowtrip://auth/callback",
  }).toString();
  return c.json(S.GoogleUrl.parse({ url: url.toString() }));
});
auth.post(route("/api/v1/auth/google/exchange"), async (c) => {
  const { code, verifier, client } = await body(c, S.GoogleExchange);
  const response = await authCall(c.env, "token?grant_type=pkce", {
    auth_code: code,
    code_verifier: verifier,
  });
  const token = response.access_token;
  if (typeof token !== "string") throw unauthorized();
  return finish(c, response, await subject(c, token), token, client);
});
async function finish(
  c: Ctx,
  response: Record<string, unknown>,
  id: string,
  token: string,
  client?: S.LoginSide,
) {
  await withDatabase(dbUrl(c), async (sql) => {
    await sql`select trip.claim_invite(${id})`;
  });
  const p = await profile(c, id);
  if (client === "admin" && !p?.operator) throw forbidden();
  if (p)
    return c.json(
      S.Session.parse({
        ...p.identity,
        ...(client
          ? await issue(c, id, token, client)
          : { token, expiresAt: Number(response.expires_at) * 1000 }),
      }),
    );
  const ticket = crypto.randomUUID(),
    hash = await digest(token);
  await withDatabase(dbUrl(c), async (sql) => {
    await sql`insert into trip.tickets(id,user_id,token_hash) values(${ticket},${id},${hash})`;
  });
  return c.json(S.Verification.parse({ ticket, registrationToken: token }));
}
auth.post(route("/api/v1/auth/register"), async (c) => {
  const {
    registrationToken: token,
    client,
    ticket,
    nickname,
    avatar,
  } = await body(c, S.Registration);
  if (!nickname.trim()) throw new ApiFailure(400, "NICKNAME");
  const id = await subject(c, token),
    hash = await digest(token);
  const expiresAt = verifiedExpiry(token);
  const session = S.Session.parse({
    userId: id,
    token,
    nickname: nickname.trim(),
    avatar,
    expiresAt,
  });
  await withDatabase(dbUrl(c), async (sql) =>
    sql.begin(async (tx) => {
      const consumed =
        await tx`delete from trip.tickets where id::text=${ticket} and user_id=${id} and token_hash=${hash} and expires_at>now() returning id`;
      if (!consumed.length) throw badTicket();
      const saved =
        await tx`insert into trip.profiles(id,nickname,avatar) values(${id},${session.nickname},${avatar}) on conflict (id) do nothing returning id`;
      if (!saved.length) throw badTicket();
    }),
  );
  return c.json(
    client ? { ...session, ...(await issue(c, id, token, client)) } : session,
  );
});
auth.post(route("/api/v1/auth/renew"), async (c) => {
  const { id, hash, client } = await login(c);
  const p = await profile(c, id);
  if (!p) throw unauthorized();
  if (client === "admin" && !p.operator) throw forbidden();
  const expiry = deadline(client);
  const [row] = await withDatabase(
    dbUrl(c),
    (sql) =>
      sql`update trip.login_sessions set expires_at=greatest(expires_at,${expiry}) where token_hash=${hash} and expires_at>now() returning expires_at`,
  );
  if (!row) throw unauthorized();
  return c.json({ expiresAt: row.expires_at.getTime() });
});
auth.get(route("/api/v1/auth/me"), async (c) => c.json(await actor(c)));
auth.post(route("/api/v1/auth/logout"), async (c) => {
  const hash = await digest(bearer(c));
  await withDatabase(dbUrl(c), async (sql) => {
    await sql`delete from trip.login_sessions where token_hash=${hash}`;
    await sql`delete from trip.push_devices where session_hash=${hash}`;
  });
  if (!bearer(c).startsWith(sessionPrefix))
    await authCall(c.env, "logout?scope=local", {}, bearer(c));
  return c.json({ ok: true });
});
