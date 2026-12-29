import { test } from "node:test";
import assert from "node:assert/strict";
import { authCall } from "./auth.ts";
import worker from "./entries/workers.ts";
import { ApiError, GoogleUrl } from "@yellow-trip/contract/schemas";
const env = {
  SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
};
const post = (path: string, body: unknown) =>
  worker.request(
    "/api/v1/auth/" + path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    },
    env,
  );
test("reject malformed requests before DB or Auth access", async () => {
  for (const [path, data] of [
    ["password-login", { email: "bad", password: "password" }],
    [
      "password-confirm",
      {
        purpose: "reset",
        challengeId: "example",
        code: "123456",
        password: "short",
      },
    ],
    [
      "password-confirm",
      {
        purpose: "signup",
        challengeId: "example",
        code: "123456",
        password: "汉".repeat(25),
      },
    ],
    ["code", { channel: "email", address: "invalid" }],
    ["verify", { challengeId: "123", code: "wrong" }],
    ["register", { ticket: "abc", nickname: "test", avatar: null }],
    ["google", { client: "https://example.com", challenge: "a".repeat(43) }],
  ] as const) {
    const res = await post(path, data);
    assert.equal(res.status, 400);
    assert.equal(ApiError.parse(await res.json()).code, "INVALID_INPUT");
  }
  assert.equal((await worker.request("/api/v1/auth/me")).status, 401);
});
test("Google login pins the project and callback and uses S256", async () => {
  for (const client of ["admin", "app"]) {
    const res = await post("google", {
      client,
      challenge: "a".repeat(43),
      redirect_to: "https://example.org",
    });
    const url = new URL(GoogleUrl.parse(await res.json()).url);
    assert.equal(url.origin, env.SUPABASE_URL);
    assert.equal(url.searchParams.get("provider"), "google");
    assert.equal(url.searchParams.get("code_challenge_method"), "s256");
    assert.equal(
      url.searchParams.get("redirect_to"),
      client === "app"
        ? "yellowtrip://auth/callback"
        : "https://yellow-trip-admin-dev.pages.dev/",
    );
  }
});
test("Supabase request sends publishable key and never forwards a caller-supplied role", async (t) => {
  const fetcher = t.mock.method(globalThis, "fetch", async () =>
    Response.json({}),
  );
  await authCall(env, "otp", { email: "test@example.org", create_user: true });
  const [url, init] = fetcher.mock.calls[0].arguments as unknown as [
    string,
    RequestInit,
  ];
  assert.equal(url, env.SUPABASE_URL + "/auth/v1/otp");
  assert.equal(
    new Headers(init.headers).get("apikey"),
    env.SUPABASE_PUBLISHABLE_KEY,
  );
  assert.equal(new Headers(init.headers).has("authorization"), false);
  fetcher.mock.mockImplementation(
    async () => new Response("private provider error", { status: 429 }),
  );
  await assert.rejects(authCall(env, "otp", {}), { code: "RATE_LIMIT" });
});

test("English API errors are independent of Accept-Language; clients translate by code", async () => {
  const { errors, businessError } =
    await import("@yellow-trip/contract/schemas");
  for (const [code, [english, chinese]] of Object.entries(errors)) {
    assert.match(english, /^[\x20-\x7e]+$/);
    assert.equal(businessError(code, "en-US"), english);
    assert.equal(businessError(code, "zh-CN"), chinese);
  }
  assert.equal(businessError("constructor", "en"), errors.UNAVAILABLE[0]);
  const res = await worker.request("/api/v1/admin/data", {
    headers: { "Accept-Language": "zh-CN" },
  });
  assert.equal(res.status, 401);
  const error = ApiError.parse(await res.json());
  assert.equal(error.message, errors.UNAUTHORIZED[0]);
  assert.equal(businessError(error.code, "zh-Hans"), "请重新登录");
});
