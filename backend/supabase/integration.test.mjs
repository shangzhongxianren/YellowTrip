import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "@yellow-trip/contract/schemas";
import { createApp } from "../src/app.ts";

test("email registration, Google sign-in, admin isolation and publishing", async (t) => {
  const port = process.env.TRIP_TEST_PORT;
  assert.match(port, /^\d+$/);
  const objects = new Map();
  const env = {
    MEDIA_CDN: "https://media.example.org",
    MEDIA: {
      async put(key, body, options) {
        objects.set(key, {
          bytes: Buffer.from(await new Response(body).arrayBuffer()),
          ...options.httpMetadata,
        });
      },
      async delete(key) {
        objects.delete(key);
      },
    },
    SUPABASE_URL: "https://abcdefghijklmnopqrst.supabase.co",
    SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    HYPERDRIVE: {
      connectionString:
        "postgres://yellow_trip_worker:" +
        process.env.HYPERDRIVE_DB_PASSWORD +
        "@127.0.0.1:" +
        port +
        "/triptest",
    },
  };
  const app = createApp();
  const exp = Math.floor(Date.now() / 1000) + 3600;
  function account(name, n) {
    const id = "10000000-0000-4000-8000-00000000000" + n;
    const user = {
      id,
      email: name + "@example.org",
      email_confirmed_at: new Date().toISOString(),
    };
    return {
      user,
      expires_at: exp,
      access_token:
        "test." +
        Buffer.from(JSON.stringify({ sub: id, exp })).toString("base64url") +
        ".test",
    };
  }
  const admin = account("admin", 1),
    reader = account("reader", 2);
  const users = [reader, admin];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const path = url.slice(env.SUPABASE_URL.length);
    const data = init.body && JSON.parse(init.body);
    if (path === "/auth/v1/otp" && data.create_user) return Response.json({});
    if (
      path === "/auth/v1/verify" &&
      data.token === "123456" &&
      data.type === "email"
    ) {
      const session = users.find((x) => x.user.email === data.email);
      if (session) return Response.json(session);
    }
    if (
      path === "/auth/v1/token?grant_type=pkce" &&
      data.auth_code === "approved" &&
      data.code_verifier === "a".repeat(64)
    )
      return Response.json(admin);
    if (path === "/auth/v1/user") {
      const session = users.find(
        (x) => "Bearer " + x.access_token === init.headers.Authorization,
      );
      if (session) return Response.json(session.user);
    }
    return Response.json({}, { status: 400 });
  });
  async function call(
    path,
    body,
    token,
    status = 200,
    method = body ? "POST" : "GET",
  ) {
    const headers = { "Content-Type": "application/json" };
    if (path.endsWith("/comments") && body)
      headers["Idempotency-Key"] = "test-comment";
    if (token) headers.Authorization = "Bearer " + token;
    const res = await app.request(
      "/api/v1/" + path,
      { method, headers, body: JSON.stringify(body) },
      env,
    );
    const data = await res.json();
    assert.equal(
      res.status,
      status,
      path + " returned " + res.status + " " + (data.code ?? ""),
    );
    return data;
  }
  const challenge = await call("auth/code", {
    channel: "email",
    address: reader.user.email,
  });
  const proof = { challengeId: challenge.challengeId, code: "123456" };
  await call("auth/verify", { ...proof, code: "999999" }, null, 400);
  const credentials = await call("auth/verify", proof);
  assert.ok(credentials.ticket);
  await call("auth/verify", proof, null, 400);
  const form = { ...credentials, nickname: "Reader", avatar: null };
  const session = S.Session.parse(await call("auth/register", form));
  await call("auth/register", form, null, 401);
  assert.equal((await call("auth/me", undefined, session.token)).admin, false);
  await call("admin/data", undefined, session.token, 403);
  const owner = S.Session.parse(
    await call("auth/google/exchange", {
      code: "approved",
      verifier: "a".repeat(64),
    }),
  );
  assert.equal((await call("auth/me", undefined, owner.token)).admin, true);
  const readAdmin = async () =>
    S.AdminData.parse(await call("admin/data", undefined, owner.token));
  const preview = S.PostDetail.parse(await call("posts/r2-preview"));
  assert.equal(preview.media[1].durationMs, 24000);
  assert.equal(preview.cover.url, "https://media-dev.mewpupu.com/travel.png");
  const original = (await readAdmin()).articles.find((x) => x.id === "coffee");
  assert.ok(original);
  async function upload(file, token, status = 200) {
    const bytes = readFileSync(
      new URL("../../admin/public/" + file, import.meta.url),
    );
    const form = new FormData();
    form.set("file", new Blob([bytes]), file);
    const res = await app.request(
      "/api/v1/admin/media",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: form,
      },
      env,
    );
    assert.equal(res.status, status);
    if (status !== 200) return;
    const saved = S.Upload.parse(await res.json());
    const url = new URL(saved.url);
    assert.equal(url.origin, env.MEDIA_CDN);
    const object = objects.get(url.pathname.slice(1));
    assert.ok(object.bytes.equals(bytes));
    assert.equal(
      object.contentType,
      file.endsWith(".mp4") ? "video/mp4" : "image/png",
    );
    assert.match(object.cacheControl, /immutable/);
    return saved;
  }
  await upload("sample.mp4", session.token, 403);
  assert.equal(objects.size, 0);
  const photo = await upload("travel.png", owner.token);
  const video = await upload("sample.mp4", owner.token);
  assert.ok(video.durationMs > 0 && video.durationMs <= 900000);
  const draft = {
    ...original,
    blocks: [
      { type: "image", value: photo.url },
      { type: "text", value: "Mixed media" },
      { type: "video", value: video.url, durationMs: video.durationMs },
    ],
    id: "integration",
    publish: false,
    title: "Integration",
  };
  await call("admin/articles", draft, owner.token, 200, "PUT");
  await call("posts/integration", undefined, null, 404);
  await call(
    "admin/articles",
    { ...draft, publish: true },
    owner.token,
    200,
    "PUT",
  );
  const detail = S.PostDetail.parse(
    await call("posts/integration?lat=22.54&lng=113.93"),
  );
  assert.deepEqual(detail.blocks, draft.blocks);
  assert.equal(detail.cover.url, photo.url);
  assert.equal(detail.media[1].url, video.url);
  assert.ok(detail.distanceM > 0 && detail.distanceM < 20000);
  for (const action of ["like", "save"]) {
    const update = () =>
      call(
        "posts/integration/" + action,
        { active: true },
        session.token,
        200,
        "PUT",
      );
    assert.equal((await update()).count, 1);
    assert.equal((await update()).count, 1);
  }
  const send = () =>
    call("posts/integration/comments", { content: "hello" }, session.token);
  const posted = S.Posted.parse(await send());
  assert.equal((await send()).comment.id, posted.comment.id);
  assert.equal(
    (
      await call(
        "comments/" + posted.comment.id + "/like",
        { active: true },
        owner.token,
        200,
        "PUT",
      )
    ).count,
    1,
  );
  const credit = {
    shopId: "coffee",
    ref: "INTEGRATION",
    amountMinor: 10000,
    memo: "",
  };
  const receipt = await call("admin/credits", credit, owner.token);
  assert.equal(
    (await call("admin/credits", credit, owner.token)).id,
    receipt.id,
  );
  await call(
    "admin/credits",
    { ...credit, amountMinor: 20000 },
    owner.token,
    409,
  );
  const campaign = {
    id: "paid",
    shopId: "coffee",
    postId: "integration",
    tier: "basic",
    mode: "impression",
    quantity: 1000,
  };
  await call("admin/campaigns", campaign, owner.token);
  await call("admin/campaigns", campaign, owner.token);
  const merchant = (await readAdmin()).shops.find((x) => x.id === "coffee");
  assert.equal(merchant.balanceMinor, 8000);
  assert.equal(merchant.lockedMinor, 2000);
  assert.equal((await readAdmin()).operator.role, "super_admin");
  const staff = "admin/staff";
  const entry = {
    name: "审阅",
    email: reader.user.email.toUpperCase(),
    role: "reviewer",
    enabled: true,
  };
  await call(staff, undefined, session.token, 403);
  await call(staff, { ...entry, role: "super_admin" }, owner.token, 400);
  await call(
    staff,
    { ...entry, email: admin.user.email },
    owner.token,
    409,
    "PUT",
  );
  await call(staff, entry, owner.token);
  await call(staff, entry, owner.token, 409);
  await call("admin/data", undefined, session.token, 403);
  const challenge2 = await call("auth/code", {
    channel: "email",
    address: reader.user.email,
  });
  const reviewer = await call("auth/verify", {
    challengeId: challenge2.challengeId,
    code: "123456",
  });
  assert.equal(reviewer.nickname, "Reader");
  const roster = S.StaffList.parse(await call(staff, undefined, owner.token));
  assert.ok(roster.some((x) => x.email === reader.user.email && x.claimed));
  const limited = await call("admin/data", undefined, reviewer.token);
  assert.equal(limited.operator.role, "reviewer");
  assert.ok(limited.articles.length);
  for (const key of ["users", "receipts", "campaigns", "metrics"])
    assert.deepEqual(limited[key], []);
  assert.ok(limited.shops.every((x) => !x.balanceMinor && !x.lockedMinor));
  await call(staff, undefined, reviewer.token, 403);
  await call("admin/articles", draft, reviewer.token, 403, "PUT");
  await call("admin/credits", credit, reviewer.token, 403);
  await call("admin/media", {}, reviewer.token, 403);
  await call(
    staff,
    { ...entry, name: "运营", role: "admin" },
    owner.token,
    200,
    "PUT",
  );
  const operations = await call("admin/data", undefined, reviewer.token);
  assert.deepEqual(operations.operator, { name: "运营", role: "admin" });
  assert.ok(operations.receipts.length);
  await call(staff, undefined, reviewer.token, 403);
  await call(staff, entry, reviewer.token, 403, "PUT");
  await call(staff, { ...entry, enabled: false }, owner.token, 200, "PUT");
  await call("admin/data", undefined, reviewer.token, 403);
  assert.equal((await call("auth/me", undefined, reviewer.token)).admin, false);
});
