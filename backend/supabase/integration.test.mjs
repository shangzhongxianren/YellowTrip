import { verifyFeed } from "./verify-feed.mjs";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "@yellow-trip/contract/schemas";
import postgres from "postgres";
import { generateKeyPairSync } from "node:crypto";
import { processPush } from "../src/push.ts";
import { processTranslations } from "../src/translations.ts";

import { createApp } from "../src/app.ts";

test("email registration, Google sign-in, admin isolation and publishing", async (t) => {
  const port = process.env.TRIP_TEST_PORT;
  assert.match(port, /^\d+$/);
  const objects = new Map();
  const env = {
    AI: {
      async run(model, { messages }) {
        assert.ok(model.startsWith("@cf/"));
        return {
          choices: [{ message: { content: "FR " + messages[1].content } }],
        };
      },
    },
    MEDIA_CDN: "https://media.example.org",
    MEDIA: {
      async get(key) {
        const entry = objects.get(key);
        return entry ? new Response(entry.bytes) : null;
      },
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
  const durations = new Map();
  const paths = JSON.parse(
    readFileSync(
      new URL("../../contract/generated/openapi.json", import.meta.url),
      "utf8",
    ),
  ).paths;
  const benchmarks = Object.entries(paths).flatMap(([path, verbs]) =>
    Object.keys(verbs).map((v) => ({
      key: v.toUpperCase() + " " + path,
      pattern: new RegExp("^" + path.replace(/\{[^}]+\}/g, "[^/]+") + "$"),
      verb: v.toUpperCase(),
    })),
  );
  const request = app.request.bind(app);
  app.request = async (path, init, ...args) => {
    const response = await request(path, init, ...args);
    if (response.ok) {
      const op = benchmarks.find(
        (o) => o.verb === init.method && o.pattern.test(path.split("?")[0]),
      );
      assert.ok(op, path);
      const ms = Number(
        response.headers.get("Server-Timing")?.match(/worker;dur=(\d+)/)?.[1],
      );
      assert.ok(Number.isFinite(ms));
      const times = durations.get(op.key) ?? [];
      times.push(ms);
      durations.set(op.key, times);
    }
    return response;
  };
  t.after(() => {
    const rows = benchmarks.map(({ key }) => {
      const times = durations.get(key) ?? [];
      return {
        key,
        n: times.length,
        max: times.length ? Math.max(...times) : null,
        over: times.filter((x) => x >= 250).length,
      };
    });
    console.log(
      "Isolated worker timings in ms, stubbed Auth, AI and object storage",
      JSON.stringify(rows),
    );
    if (process.env.TRIP_ASSERT_TIMINGS === "1")
      assert.deepEqual(
        rows.filter((row) => !row.n || row.over),
        [],
      );
  });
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
        Buffer.from(JSON.stringify({ sub: id, exp, session_id: id })).toString(
          "base64url",
        ) +
        ".test",
    };
  }
  const admin = account("admin", 1),
    reader = account("reader", 2);
  const users = [reader, admin];
  let readerPassword;
  const deliveries = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url === "https://oauth2.googleapis.com/token")
      return Response.json({ access_token: "local-test" });
    if (
      url === "https://fcm.googleapis.com/v1/projects/trip-local/messages:send"
    ) {
      deliveries.push(JSON.parse(init.body).message);
      return deliveries.length === 1
        ? Response.json({ error: {} }, { status: 503 })
        : Response.json({ name: "sent" });
    }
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
    if (path === "/auth/v1/logout?scope=local")
      return new Response(null, { status: 204 });
    if (
      path === "/auth/v1/token?grant_type=password" &&
      readerPassword &&
      data.password === readerPassword &&
      data.email === reader.user.email
    )
      return Response.json(reader);
    if (path === "/auth/v1/user") {
      const session = users.find(
        (x) => "Bearer " + x.access_token === init.headers.Authorization,
      );
      if (init.method === "PUT" && session === reader)
        readerPassword = data.password;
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
    requestKey = "test-comment",
  ) {
    const headers = { "Content-Type": "application/json" };
    if (path.endsWith("/comments") && body)
      headers["Idempotency-Key"] = requestKey;
    if (token) headers.Authorization = "Bearer " + token;
    const res = await app.request(
      "/api/v1/" + path,
      { method, headers, body: JSON.stringify(body) },
      env,
    );
    if (path === "admin/data" && status === 200) {
      assert.match(
        res.headers.get("Server-Timing") ?? "",
        /^worker;dur=\d+, auth;dur=\d+, db;dur=\d+$/,
      );
    }
    const data = await res.json();
    assert.equal(
      res.status,
      status,
      path + " returned " + res.status + " " + (data.code ?? ""),
    );
    return data;
  }
  await call("auth/google", { client: "app", challenge: "a".repeat(43) });
  const challenge = await call("auth/code", {
    channel: "email",
    address: reader.user.email,
  });
  const proof = { challengeId: challenge.challengeId, code: "123456" };
  await call("auth/verify", { ...proof, code: "999999" }, null, 400);
  const signup = { ...proof, password: "test-only-first", purpose: "signup" };
  await call("auth/password-confirm", { ...signup, code: "000000" }, null, 400);
  assert.equal(readerPassword, undefined);
  const credentials = await call("auth/password-confirm", signup);
  assert.equal(readerPassword, signup.password);

  assert.ok(credentials.ticket);
  await call("auth/verify", proof, null, 400);
  const form = {
    ...credentials,
    client: "app",
    nickname: "Reader",
    avatar: null,
  };
  const registered = S.Session.parse(await call("auth/register", form));
  assert.ok(
    Math.abs(registered.expiresAt - Date.now() - 30 * 86400000) < 10000,
  );
  assert.equal(
    (await call("auth/me", undefined, registered.token)).userId,
    reader.user.id,
  );
  const loginWithPassword = (password, status = 200) =>
    call(
      "auth/password-login",
      { email: reader.user.email, password },
      null,
      status,
    );
  await loginWithPassword("not-valid", 400);
  const emailSession = await loginWithPassword(signup.password);
  assert.equal(emailSession.userId, reader.user.id);
  assert.equal(
    (await call("auth/password-account", undefined, emailSession.token)).email,
    reader.user.email,
  );
  const confirm = async (purpose, token, status = 200) => {
    const { challengeId } = await call("auth/code", {
      channel: "email",
      address: reader.user.email,
    });
    return call(
      "auth/password-confirm",
      { challengeId, code: "123456", purpose, password: "test-only-next" },
      token,
      status,
    );
  };
  await confirm("signup", null, 409);
  await confirm("change", admin.access_token, 403);
  assert.equal(readerPassword, signup.password);
  const changed = await confirm("change", emailSession.token);
  await call("auth/me", undefined, emailSession.token, 401);
  await call("auth/me", undefined, changed.token);
  await loginWithPassword(signup.password, 400);
  await loginWithPassword("test-only-next");
  await call("auth/logout", {}, registered.token);
  await call("auth/renew", {}, registered.token, 401);
  // Legacy clients still use a verified JWT for the mixed customer/merchant fixtures.
  const session = { ...registered, token: reader.access_token };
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
  async function shiftExpiry(client, seconds) {
    const sql = postgres(env.HYPERDRIVE.connectionString, { max: 1 });
    try {
      await sql`update trip.login_sessions set expires_at=now()+${seconds}::int*interval '1 second' where client=${client}`;
    } finally {
      await sql.end();
    }
  }
  for (const [client, days] of [
    ["app", 30],
    ["admin", 7],
  ]) {
    const result = await call("auth/google/exchange", {
      client,
      code: "approved",
      verifier: "a".repeat(64),
    });
    assert.ok(
      Math.abs(result.expiresAt - Date.now() - days * 86400000) < 10000,
    );
    assert.equal(
      (await call("auth/me", undefined, result.token)).userId,
      owner.userId,
    );
    await call(
      "admin/data",
      undefined,
      result.token,
      client === "app" ? 403 : 200,
    );
    await shiftExpiry(client, 3600);
    const renewed = await call("auth/renew", {}, result.token);
    assert.ok(
      Math.abs(renewed.expiresAt - Date.now() - days * 86400000) < 10000,
    );
    if (client === "app") await shiftExpiry(client, -1);
    else await call("auth/logout", {}, result.token);
    await call("auth/me", undefined, result.token, 401);
    await call("auth/renew", {}, result.token, 401);
  }

  const readAdmin = async () =>
    S.AdminData.parse(await call("admin/data", undefined, owner.token));
  const preview = S.PostDetail.parse(await call("posts/r2-preview"));
  assert.equal(preview.preview.mediaCount, 6);
  assert.equal(preview.video, false);
  const guidePath = "guides?regionId=sz&locale=zh-Hans&limit=1";
  const guideFirst = S.GuidePage.parse(await call(guidePath));
  assert.equal(guideFirst.nextCursor, "1");
  const guideLast = S.GuidePage.parse(
    await call(guidePath + "&cursor=" + guideFirst.nextCursor),
  );
  assert.equal(guideLast.nextCursor, null);
  const entries = [...guideFirst.items, ...guideLast.items];
  assert.deepEqual(
    new Set(entries.map((g) => g.merchant.id)),
    new Set(["demo-guide-coast", "demo-guide-town"]),
  );
  for (const { post, merchant } of entries) {
    const article = S.PostDetail.parse(await call("posts/" + post.id));
    assert.equal(article.merchant.id, merchant.id);
    assert.equal(article.merchant.category, "导游");
    assert.equal(article.title, post.title);
  }
  assert.equal((await call("guides?regionId=gz")).items.length, 0);
  assert.equal(
    (await call("guides?q=" + encodeURIComponent("南头古城"))).items.length,
    1,
  );
  const pins = S.MapPage.parse(
    await call("map/shops?regionId=sz&lat=22.545&lng=113.923"),
  ).items;
  assert.equal(pins.filter((x) => x.id === "coffee").length, 1);
  assert.equal(pins.find((x) => x.id === "coffee").distanceM, 0);
  assert.ok(
    pins.every(
      (x, i) =>
        x.distanceM !== null &&
        x.distanceM <= 20000 &&
        (!i || pins[i - 1].distanceM <= x.distanceM),
    ),
  );
  assert.ok(!pins.some((x) => x.id === "sea"));
  const cityPins = S.MapPage.parse(await call("map/shops?regionId=sz")).items;
  assert.ok(cityPins.some((x) => x.id === "coffee"));
  assert.ok(cityPins.every((x) => x.distanceM === null));
  const shortFilm = S.PostDetail.parse(await call("posts/coffee-video"));
  assert.equal(shortFilm.video, true);
  assert.match(shortFilm.cover.url, /\/sample\.v1\.poster\.jpg$/);
  assert.deepEqual(shortFilm.cover, shortFilm.media[0].poster);
  assert.equal(shortFilm.cover.width / shortFilm.cover.height, 16 / 9);
  assert.equal(shortFilm.preview.videoUrl, shortFilm.media[0].url);
  assert.equal(shortFilm.preview.durationMs, 24000);
  assert.equal(preview.preview.durationMs, undefined);
  assert.equal(preview.preview.videoUrl, undefined);
  assert.equal(shortFilm.media[0].kind, "video");
  assert.equal(shortFilm.merchant.id, "coffee");
  assert.equal(shortFilm.media[0].durationMs, 24000);
  assert.ok(shortFilm.body.length > 30);
  assert.equal(preview.media.at(-1).durationMs, 24000);
  assert.deepEqual(
    preview.blocks.slice(6).map((block) => block.type),
    ["text", "video"],
  );
  for (const id of ["coffee", "bbq", "sea", "art", "hill", "r2-preview"]) {
    const post =
      id === "r2-preview"
        ? preview
        : S.PostDetail.parse(await call("posts/" + id));
    const images = post.media.filter((item) => item.kind === "image");
    assert.equal(post.preview.mediaCount, id === "r2-preview" ? 6 : 3);
    assert.equal(
      new Set(images.map((item) => item.url)).size,
      post.preview.mediaCount,
    );
    assert.equal(post.cover.url, images[0].url);
  }
  assert.equal(preview.cover.url, "https://media-dev.mewpupu.com/travel.png");
  const boot = await readAdmin();
  assert.equal(boot.identity.userId, owner.userId);
  assert.equal(boot.identity.admin, true);
  assert.equal(boot.metrics.length, 60);
  assert.equal(
    preview.preview.mediaCount,
    preview.blocks.findIndex((b) => b.type === "text"),
  );
  const original = boot.articles.find((x) => x.id === "coffee");
  assert.ok(original);
  async function upload(
    file,
    token,
    status = 200,
    endpoint = "/api/v1/admin/media",
  ) {
    const bytes = readFileSync(
      new URL("../../admin/public/" + file, import.meta.url),
    );
    const form = new FormData();
    form.set("file", new Blob([bytes]), file);
    const res = await app.request(
      endpoint,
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
    if (file.endsWith(".mp4")) {
      assert.equal(object, undefined);
      assert.match(saved.url, /\.m3u8$/);
      const encrypted = objects.get(
        "sealed/" + url.pathname.split("/").pop().split(".")[0] + "/0",
      );
      assert.equal(encrypted.bytes.length, bytes.length + 16);
      assert.ok(!encrypted.bytes.subarray(0, 32).equals(bytes.subarray(0, 32)));
      return saved;
    }
    assert.ok(object.bytes.equals(bytes));
    assert.equal(
      object.contentType,
      file.endsWith(".jpg") ? "image/jpeg" : "image/png",
    );
    assert.match(object.cacheControl, /immutable/);
    return saved;
  }
  await upload("sample.mp4", session.token, 403);
  assert.equal(objects.size, 0);
  const photo = await upload("travel.png", owner.token);
  const video = await upload("sample.mp4", owner.token);
  assert.equal(video.durationMs, 24000);
  // Include a valid trailing free box so the final request crosses the part boundary.
  const sample = readFileSync(
    new URL("../../admin/public/sample.mp4", import.meta.url),
  );
  const padded = Buffer.alloc(4194304 + 256);
  assert.ok(sample.length + 8 < padded.length);
  sample.copy(padded);
  padded.writeUInt32BE(padded.length - sample.length, sample.length);
  padded.write("free", sample.length + 4);
  const cover = readFileSync(
    new URL("../../admin/public/sample.v1.poster.jpg", import.meta.url),
  );
  async function sendPart(index, id, token, status = 200, total = 2) {
    const form = new FormData();
    form.set("index", String(index));
    form.set("total", String(total));
    if (id) form.set("id", id);
    if (index === total - 1)
      form.set("poster", new Blob([cover]), "poster.jpg");
    form.set(
      "file",
      new Blob([
        total === 4 && index > 0
          ? Buffer.alloc(index === 3 ? 128 : 4194304, index)
          : padded.subarray(index * 4194304, (index + 1) * 4194304),
      ]),
      "part",
    );
    const res = await app.request(
      "/api/v1/admin/video-part",
      {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
        body: form,
      },
      env,
    );
    assert.equal(res.status, status);
    if (status === 200) return S.VideoPart.parse(await res.json());
  }
  await sendPart(0, null, session.token, 403);
  await sendPart(0, null, owner.token, 400, 2561);
  await sendPart(0, null, owner.token, 200, 2560);
  const pending = await sendPart(0, null, owner.token);
  assert.equal(pending.media, undefined);
  const finished = await sendPart(1, pending.id, owner.token);
  assert.equal(finished.media.durationMs, 24000);
  assert.deepEqual(
    objects.get("trip-media/" + pending.id + ".v1.poster.jpg").bytes,
    cover,
  );
  assert.deepEqual(await sendPart(1, pending.id, owner.token), finished);
  const batch = await sendPart(0, null, owner.token, 200, 4);
  await sendPart(2, batch.id, owner.token, 200, 4);
  await sendPart(3, batch.id, owner.token, 400, 4);
  const encryptedPart = objects.get("sealed/" + batch.id + "/2").bytes;
  await Promise.all(
    [1, 2].map((index) => sendPart(index, batch.id, owner.token, 200, 4)),
  );
  assert.deepEqual(
    objects.get("sealed/" + batch.id + "/2").bytes,
    encryptedPart,
  );
  const complete = await sendPart(3, batch.id, owner.token, 200, 4);
  assert.equal(complete.media.durationMs, 24000);
  const selectedFrame = await upload("sample.v1.poster.jpg", owner.token);
  const draft = {
    ...original,
    blocks: [
      { type: "image", value: photo.url },
      { type: "text", value: "Mixed media" },
      {
        type: "video",
        value: video.url,
        durationMs: video.durationMs,
        posterUrl: selectedFrame.url,
      },
    ],
    id: "integration",
    publish: false,
    title: "Integration",
    topics: ["海边", "Coffee", "coffee"],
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
  const waiting = async () =>
    (await call("admin/data", undefined, owner.token)).articles.find(
      (p) => p.id === draft.id,
    );
  assert.equal((await waiting()).publishPending, true);
  await call("posts/integration", undefined, null, 404);
  await call("admin/articles", draft, owner.token, 200, "PUT");
  assert.equal((await waiting()).publishPending, false);
  await call(
    "admin/articles",
    { ...draft, publish: true },
    owner.token,
    200,
    "PUT",
  );
  const queryVideo = "admin/video?url=" + encodeURIComponent(video.url);
  assert.equal(
    (await call(queryVideo, undefined, owner.token)).status,
    "queued",
  );
  const vdb = postgres(env.HYPERDRIVE.connectionString, { max: 1 });
  const tier = { key: "ab".repeat(16), durations: [3, 3, 3, 3, 3, 3, 3, 3] };
  try {
    await vdb`update trip.video_jobs set status='failed' where url=${video.url}`;
    assert.equal((await waiting()).publishPending, true);
    await call("posts/integration", undefined, null, 404);
    await call("admin/video", { url: video.url }, owner.token);
    await vdb`update trip.video_jobs set status='ready',renditions=${JSON.stringify({ low: tier, high: tier, prefix: "hls/test" })}::text::jsonb where url=${video.url}`;
  } finally {
    await vdb.end();
  }
  const playback = { url: video.url, launch: false };
  const online = await waiting();
  assert.ok(online.publishedAt);
  assert.equal(online.publishPending, false);
  assert.equal(
    (await call("posts/integration")).media[1].poster.url,
    selectedFrame.url,
  );
  const editorPreview = await call(queryVideo, undefined, owner.token);
  assert.ok(editorPreview.previewPath.endsWith("master.m3u8"));
  const previewFile = (name) =>
    request(
      editorPreview.previewPath.replace("master.m3u8", name),
      { method: "GET" },
      env,
    );
  assert.match(
    await (await previewFile("low.m3u8")).text(),
    /preview-low-0\.ts/,
  );
  objects.set("hls/test/low/0.ts", { bytes: Buffer.alloc(188, 1) });
  assert.equal((await previewFile("preview-low-0.ts")).status, 200);
  assert.equal((await previewFile("preview-low-9.ts")).status, 403);
  await call("playback", playback, session.token);
  await call("playback", { ...playback, launch: true }, null, 403);
  const pool = { enabled: true, seconds: 6, urls: [video.url] };
  await call("admin/midroll", pool, session.token, 403, "PUT");
  await call("admin/midroll", pool, owner.token, 200, "PUT");
  assert.deepEqual(await call("admin/midroll", undefined, owner.token), pool);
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
  await call("playback", playback, null, 401);
  const ticket = await call("playback", playback, session.token);
  assert.equal(ticket.length, 0);
  const keyPath = ticket.path.replace("master.m3u8", "main-low.key");
  const keyResponse = await request(keyPath, { method: "GET" }, env);
  assert.equal(keyResponse.status, 200);
  assert.equal((await keyResponse.arrayBuffer()).byteLength, 16);
  assert.equal(
    (await request(keyPath.replace(".none.", ".fake."), { method: "GET" }, env))
      .status,
    403,
  );
  assert.deepEqual(detail.topics, ["海边", "coffee"]);
  const byTopic = async (term) =>
    (await call("search?regionId=sz&q=" + encodeURIComponent(term))).items.map(
      (x) => x.post.id,
    );
  assert.deepEqual(await byTopic("#海边"), ["integration"]);
  assert.deepEqual(await byTopic("＃Coffee"), ["integration"]);
  assert.deepEqual(await byTopic("#海"), []);
  assert.ok((await byTopic("海边")).includes("integration"));
  await call(
    "admin/articles",
    { ...draft, topics: ["#bad"] },
    owner.token,
    400,
    "PUT",
  );
  assert.equal(detail.cover.url, photo.url);
  assert.ok(
    detail.related.length > 0 && detail.related.every((x) => x.id !== draft.id),
  );
  assert.match(detail.googleMapsUrl, /google\.com\/maps/);
  const adPath = "admin/launch-ad",
    publicAd = "home/launch-ad";
  assert.equal((await call(publicAd)).ad, null);
  const imageAd = {
    mediaUrl: photo.url,
    shopId: "coffee",
    kind: "image",
    enabled: true,
    seconds: 5,
  };
  await call(adPath, imageAd, session.token, 403, "PUT");
  await call(adPath, undefined, session.token, 403);
  for (const bad of [
    { seconds: 0 },
    { seconds: 16 },
    { seconds: 2.5 },
    { shopId: "missing" },
    { kind: "video" },
    { mediaUrl: "https://test.example.org/x.jpg" },
  ])
    await call(adPath, { ...imageAd, ...bad }, owner.token, 400, "PUT");
  await call(adPath, imageAd, owner.token, 200, "PUT");
  assert.deepEqual((await call(publicAd)).ad, imageAd);
  const minePath = "admin/mine-ad",
    minePublic = "home/mine-ad";
  const preset = { enabled: true, ...S.bannerPreset("home") };
  await call("admin/home-banner", preset, owner.token, 200, "PUT");
  assert.deepEqual((await call("home/home-banner")).ad, preset);
  await call(
    "admin/home-banner",
    { ...preset, shopId: "coffee" },
    owner.token,
    400,
    "PUT",
  );
  const cropped = await upload("banner-mine-v1.jpg", owner.token);
  const banner = { enabled: true, shopId: "coffee", mediaUrl: cropped.url };
  await call(
    minePath,
    { ...banner, mediaUrl: photo.url },
    owner.token,
    400,
    "PUT",
  );
  await call("admin/home-banner", banner, session.token, 403, "PUT");
  await call("admin/home-banner", banner, owner.token, 200, "PUT");
  assert.deepEqual((await call("home/home-banner")).ad, banner);
  assert.equal((await call(minePublic)).ad, null);
  await call(minePath, undefined, session.token, 403);
  await call(minePath, banner, session.token, 403, "PUT");
  for (const patch of [
    { mediaUrl: video.url },
    { shopId: "missing" },
    { mediaUrl: "https://test.example.org/x.jpg" },
  ])
    await call(minePath, { ...banner, ...patch }, owner.token, 400, "PUT");
  await call(minePath, banner, owner.token, 200, "PUT");
  assert.deepEqual((await call(minePublic)).ad, banner);
  await call(minePath, { ...banner, enabled: false }, owner.token, 200, "PUT");
  assert.equal((await call(minePublic)).ad, null);
  assert.equal(
    (await call(minePath, undefined, owner.token)).ad.enabled,
    false,
  );
  assert.deepEqual((await call(publicAd)).ad, imageAd);
  assert.deepEqual((await call("home/home-banner")).ad, banner);
  const carousel = "admin/home-banner";
  const saveSlides = (ads, status = 200) =>
    call(carousel, { ads }, owner.token, status, "PUT");
  await saveSlides([preset, banner]);
  assert.deepEqual((await call("home/home-banner")).ads, [preset, banner]);
  await saveSlides([banner, banner], 400);
  await saveSlides(
    [
      { ...preset, enabled: false },
      { ...banner, shopId: "missing" },
    ],
    400,
  );
  assert.deepEqual((await call("home/home-banner")).ads, [preset, banner]);
  await saveSlides([banner, { ...preset, enabled: false }]);
  assert.deepEqual((await call("home/home-banner")).ads, [banner]);
  assert.equal((await call(carousel, undefined, owner.token)).ads.length, 2);
  assert.equal((await call(minePublic)).ad, null);
  await saveSlides([]);
  assert.deepEqual(await call("home/home-banner"), { ad: null, ads: [] });
  await saveSlides([banner]);
  const clipAd = {
    ...imageAd,
    kind: "video",
    mediaUrl: video.url,
    seconds: 10,
  };
  await call(adPath, clipAd, owner.token, 200, "PUT");
  assert.deepEqual((await call(publicAd)).ad, clipAd);
  await call(adPath, { ...clipAd, enabled: false }, owner.token, 200, "PUT");
  assert.equal((await call(publicAd)).ad, null);
  assert.equal((await call(adPath, undefined, owner.token)).ad.enabled, false);
  const navPath = "admin/navigation";
  const section = {
    kind: "channel",
    title: "City Walk",
    id: "walk",
    position: 0,
  };
  const shortcut = {
    kind: "shortcut",
    id: "parks",
    title: "Parks",
    page: 2,
    position: 1,
    iconKey: "mountain",
    iconUrl: photo.url,
    category: null,
    channelId: null,
  };
  const putNav = (item, status = 200) =>
    call(navPath, item, owner.token, status, "PUT");
  const savePlacement = (props, status = 200) =>
    call(
      "admin/articles",
      { ...draft, publish: true, ...props },
      owner.token,
      status,
      "PUT",
    );
  const serviceSection = {
    ...section,
    layout: "services",
    serviceCategory: "按摩足疗",
  };
  const sublist = "home/services?category=" + encodeURIComponent("按摩足疗");
  const originalTabs = (await call(sublist)).serviceTabs;
  assert.equal(originalTabs.length, 5);
  const foot = { title: "足浴", source: "休闲足浴", icon: "foot" };
  await putNav({ ...serviceSection, serviceTabs: [foot, foot] }, 400);
  await putNav(
    { ...serviceSection, serviceTabs: [{ ...foot, icon: "unknown" }] },
    400,
  );
  await putNav({ ...serviceSection, serviceTabs: [originalTabs[1], foot] });
  assert.deepEqual((await call(sublist)).serviceTabs, [originalTabs[1], foot]);
  await putNav({ ...serviceSection, serviceTabs: null });
  assert.equal((await call(sublist)).serviceTabs, null);
  await putNav({ ...serviceSection, serviceTabs: originalTabs });
  await putNav(section);
  await putNav({ ...shortcut, iconUrl: video.url }, 409);
  await putNav({ ...shortcut, layout: "services" }, 400);
  await putNav({ ...shortcut, layout: "card", iconStyle: "round" });
  await putNav({ ...shortcut, id: "conflict", title: "Other" }, 409);
  await putNav({
    ...shortcut,
    id: "to-walk",
    title: "Walk",
    position: 2,
    channelId: section.id,
  });
  const home = S.HomeConfig.parse(
    await call("home/config?regionId=sz&locale=en"),
  );
  assert.equal(home.channels[0].title, section.title);
  assert.equal(home.shortcuts.find((x) => x.id === "parks").layout, "card");
  assert.equal(home.shortcuts.find((x) => x.id === "parks").iconStyle, "round");
  assert.ok(
    home.shortcuts.some(
      (x) => x.iconKey === "massage" && x.layout === "services",
    ),
  );
  assert.equal(home.shortcuts.find((x) => x.id === "parks").iconUrl, photo.url);
  assert.equal(home.shortcuts.find((x) => x.id === "parks").page, 2);
  assert.deepEqual(home.shortcuts.find((x) => x.id === "to-walk").target, {
    kind: "channel",
    targetId: "walk",
  });
  const target = {
    channelId: "walk",
    categoryId: "parks",
    recommended: false,
    authorRating: 4.7,
  };
  await savePlacement({ ...target, channelId: null }, 400);
  await savePlacement(target);
  const inFeed = async (filter) =>
    (await call("feed?regionId=sz&locale=en&" + filter)).items.find(
      (p) => p.id === draft.id,
    );
  assert.equal(await inFeed("mode=city"), undefined);
  assert.equal(await inFeed("mode=nearby&lat=22.54&lng=113.93"), undefined);
  assert.equal(await inFeed("mode=city&categoryId=parks"), undefined);
  assert.equal(
    (await call("search?regionId=sz&q=Integration")).items.length,
    0,
  );
  assert.equal((await inFeed("mode=channel&channelId=walk")).channelId, "walk");
  assert.equal(
    (await call("posts/coffee")).related.some((x) => x.id === draft.id),
    false,
  );
  await call("posts/integration", undefined, null, 404);
  await call("posts/integration?channelId=other", undefined, null, 404);
  assert.deepEqual(await byTopic("#海边"), []);
  const inSection = await call("posts/integration?channelId=walk");
  assert.equal(inSection.merchant.rating, null);
  assert.equal(inSection.authorRating, 4.7);
  await call(
    navPath + "?kind=shortcut&id=parks",
    undefined,
    owner.token,
    409,
    "DELETE",
  );
  await savePlacement({ ...target, recommended: true });
  assert.ok(await inFeed("mode=city&categoryId=parks"));
  assert.ok(await inFeed("mode=city"));
  assert.ok(await inFeed("mode=channel&channelId=walk"));
  await savePlacement({
    channelId: null,
    categoryId: null,
    recommended: true,
    authorRating: null,
  });
  for (const item of [shortcut, { kind: "shortcut", id: "to-walk" }, section])
    await call(
      navPath + "?kind=" + item.kind + "&id=" + item.id,
      undefined,
      owner.token,
      200,
      "DELETE",
    );
  assert.equal(detail.media[1].url, video.url);
  assert.ok(detail.distanceM > 0 && detail.distanceM < 20000);
  const device = {
    token: "test-device-" + "a".repeat(40),
    expiresAt: Date.now() + 3600000,
  };
  await call("me/push-device", device, undefined, 401, "PUT");
  await call("me/push-device", device, owner.token, 200, "PUT");
  await call("me/push-device", device, owner.token, 200, "PUT");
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
  assert.equal(
    (
      await call(
        "admin/profile",
        { nickname: " rEaDeR ", avatarUrl: null },
        owner.token,
        409,
        "PUT",
      )
    ).code,
    "NICKNAME_TAKEN",
  );
  const editProfile = { nickname: "阿旅", avatarUrl: photo.url };
  await call(
    "admin/profile",
    { ...editProfile, userId: session.userId },
    owner.token,
    400,
    "PUT",
  );
  await call("admin/profile", editProfile, owner.token, 200, "PUT");
  const identityPost = await call("posts/integration");
  assert.equal(identityPost.author.badge, "官方");
  assert.equal(identityPost.author.nickname, editProfile.nickname);
  assert.equal(identityPost.author.avatarUrl, photo.url);
  assert.equal(identityPost.author.cityName, null);
  const oldPost = await call("posts/coffee");
  assert.equal(oldPost.author.id, owner.userId);
  assert.equal(oldPost.author.nickname, editProfile.nickname);
  assert.equal(oldPost.author.avatarUrl, photo.url);
  const adminPost = (await readAdmin()).articles.find((a) => a.id === "coffee");
  assert.equal(adminPost.authorAvatarUrl, photo.url);
  assert.equal(adminPost.author, editProfile.nickname);
  const people = "people/" + owner.userId;
  await call("mentions?q=Read", undefined, null, 401);
  assert.equal(
    (await call("mentions?q=reaD", undefined, owner.token)).items[0].id,
    session.userId,
  );
  assert.equal(
    (
      await call(
        "mentions?q=" + encodeURIComponent("阿"),
        undefined,
        session.token,
      )
    ).items[0].id,
    owner.userId,
  );
  const followPath = "users/" + owner.userId + "/follow";
  await call(followPath, { active: true }, session.token, 200, "PUT");
  const publicProfile = await call(people + "?tab=posts");
  assert.equal(publicProfile.isFollowing, false);
  assert.deepEqual(await call(people + "?tab=posts"), publicProfile);
  const profile = await call(people + "?tab=posts", undefined, session.token);
  assert.ok(profile.isFollowing && profile.fans === 1 && profile.likes === 1);
  assert.equal(
    (await call(people + "/connections?tab=fans")).items[0].id,
    session.userId,
  );
  assert.equal(
    (await call("people/" + session.userId + "/connections?tab=following"))
      .items[0].id,
    owner.userId,
  );
  assert.equal(
    (await call("people/" + session.userId + "?tab=comments")).items[0].comment
      .content,
    "hello",
  );
  assert.equal(
    (await call("people/" + session.userId + "?tab=likes")).items[0].post.id,
    "integration",
  );
  await call(followPath, { active: false }, session.token, 200, "PUT");
  await call(
    "users/editorial/follow",
    { active: true },
    session.token,
    200,
    "PUT",
  );
  assert.ok(
    (await call("posts/coffee", undefined, session.token)).viewer.isFollowing,
  );
  await call(
    "users/editorial/follow",
    { active: false },
    session.token,
    200,
    "PUT",
  );
  const assign = (shopId, token = owner.token, status = 200) =>
    call(
      "admin/store-binding",
      { userId: session.userId, shopId },
      token,
      status,
      "PUT",
    );
  const otherShop = boot.shops.find((s) => s.id !== "coffee");
  const storePath = "admin/store?shopId=coffee";
  await assign("coffee");
  const restricted = await call("admin/data", undefined, session.token);
  assert.equal(restricted.operator.role, "merchant");
  assert.deepEqual(
    restricted.shops.map((s) => s.id),
    ["coffee"],
  );
  assert.equal(
    restricted.articles.length +
      restricted.metrics.length +
      restricted.users.length +
      restricted.receipts.length +
      restricted.campaigns.length,
    0,
  );
  await call("admin/navigation", undefined, session.token, 403);
  await call("admin/users", undefined, session.token, 403);
  await call("admin/shops", otherShop, session.token, 403, "PUT");
  await assign(otherShop.id, session.token, 403);
  const otherDesign = await call(
    "admin/store?shopId=" + otherShop.id,
    undefined,
    owner.token,
  );
  await call(
    "admin/store?shopId=" + otherShop.id,
    undefined,
    session.token,
    403,
  );
  await call("admin/store", otherDesign, session.token, 403, "PUT");
  const base = await call(storePath, undefined, session.token);
  const storePhoto = await upload("travel.png", session.token);
  const source = {
    name: "手冲",
    category: "咖啡",
    summary: "每日精选",
    blocks: [
      { kind: "heading", text: "豆子", bold: true, italic: false },
      { kind: "image", url: storePhoto.url },
    ],
  };
  const copy = await call(
    "admin/translate-product",
    { code: "en", source },
    session.token,
  );
  assert.equal(copy.blocks[1].url, storePhoto.url);
  assert.notEqual(copy.blocks[0].text, source.blocks[0].text);
  const item = {
    id: "brew",
    cover: storePhoto.url,
    priceMinor: 2900,
    currency: "CNY",
    active: true,
    source,
    translations: { en: copy },
  };
  const design = {
    ...base,
    cover: storePhoto.url,
    coverTone: S.imageTone([67, 91, 75]),
    products: [item, { ...item, id: "secret", active: false }],
    sections: [
      {
        id: "food",
        kind: "food",
        title: "甜点",
        items: [
          {
            id: "pie",
            name: "派",
            layout: "article",
            blocks: [
              { kind: "image", url: storePhoto.url },
              { kind: "heading", text: "每日现烤", bold: true, italic: false },
            ],
            image: storePhoto.url,
            description: "每日现烤",
            tag: "人气",
          },
        ],
      },
    ],
  };
  await call(
    "admin/store",
    { ...design, cover: photo.url },
    session.token,
    400,
    "PUT",
  );
  await call(
    "admin/store",
    { ...design, coverTone: "#ffffff" },
    session.token,
    400,
    "PUT",
  );
  const savedDesign = await call(
    "admin/store",
    design,
    session.token,
    200,
    "PUT",
  );
  await call("admin/store", design, owner.token, 409, "PUT");
  const servicePath =
    "home/services?" +
    new URLSearchParams({
      category: design.category,
      service: source.category,
      q: source.name,
      budget: "100",
      sort: "price",
    });
  const listed = await call(servicePath);
  assert.deepEqual(
    listed.items.find((x) => x.id === design.shopId).products.map((p) => p.id),
    ["brew"],
  );
  assert.ok(listed.categories.includes(source.category));
  assert.equal(savedDesign.coverTone, design.coverTone);
  assert.equal(
    listed.items.find((x) => x.id === design.shopId).coverTone,
    design.coverTone,
  );
  assert.equal(
    (await call("shops/" + design.shopId)).coverTone,
    design.coverTone,
  );
  assert.deepEqual((await call(servicePath + "&area=missing")).items, []);
  const consult = "me/chats",
    desk = "admin/chats";
  const notices = [];
  env.CHAT_EVENTS = {
    idFromName: (x) => x,
    get: () => ({
      fetch: async (r) => {
        const body = await r.text();
        if (new URL(r.url).pathname === "/issue") {
          notices.push(body);
          return new Response(crypto.randomUUID());
        }
        notices.push(JSON.parse(body));
        return new Response(null, { status: 204 });
      },
    }),
  };
  await call(consult + "?listen=1", undefined, undefined, 401);
  await call(desk + "?listen=1", undefined, session.token);
  await call(consult + "?listen=1", undefined, owner.token);
  await call(desk + "?listen=1", undefined, owner.token);
  assert.deepEqual(notices, ["s:coffee", "u:" + owner.userId, "desk"]);
  const start = () =>
    call(consult, { type: "open", shopId: "coffee" }, owner.token);
  const { id: cid } = await start();
  assert.equal((await start()).id, cid);
  const chatPath = desk + "?id=" + cid;
  const customer = consult + "?id=" + cid;
  await call(customer, undefined, session.token, 404);
  const sendItem = {
    type: "product",
    id: cid,
    key: crypto.randomUUID(),
    productId: "brew",
  };
  await call(consult, { ...sendItem, productId: "secret" }, owner.token, 404);
  await call(consult, sendItem, owner.token);
  await call(consult, sendItem, owner.token);
  assert.deepEqual(notices.at(-1), ["u:" + owner.userId, "s:coffee", "desk"]);
  delete env.CHAT_EVENTS;
  const history = await call(chatPath, undefined, session.token);
  assert.equal(history.lines.length, 1);
  assert.equal(history.lines[0].product.name, source.name);
  assert.equal(history.threads[0].unread, 1);
  const readChat = { type: "read", id: cid, through: history.lines[0].id };
  await call(desk, readChat, session.token);
  assert.equal(
    (await call(chatPath, undefined, session.token)).threads[0].unread,
    0,
  );
  const replyChat = {
    type: "text",
    id: cid,
    key: crypto.randomUUID(),
    text: "consultation",
  };
  await call(desk, replyChat, session.token);
  assert.equal(
    (await call(consult, undefined, owner.token)).threads[0].unread,
    1,
  );
  const jpeg = Buffer.from("ffd8ffe000024142ffd9", "hex").toString("base64");
  const pic = { type: "image", key: crypto.randomUUID(), id: cid, jpeg };
  await call(consult, { ...pic, jpeg: "AAAAAAAAAAAA" }, owner.token, 400);
  await call(consult, pic, owner.token);
  await call(consult, pic, owner.token);
  const pics = (await call(chatPath, undefined, session.token)).lines.filter(
    (l) => l.hasImage,
  );
  assert.equal(pics.length, 1);
  assert.equal(pics[0].text, "[图片]");
  const suffix = "?id=" + cid + "&image=" + pics[0].id;
  assert.equal(
    (await call(desk + suffix, undefined, session.token)).imageData,
    jpeg,
  );
  assert.equal(
    (await call(consult + suffix, undefined, owner.token)).imageData,
    jpeg,
  );
  await call(consult + suffix, undefined, session.token, 404);
  await call(desk, { ...readChat, through: pics[0].id }, session.token);
  await assign(otherShop.id);
  await call(desk + suffix, undefined, session.token, 404);
  await call(chatPath, undefined, session.token, 404);
  await call(desk, replyChat, session.token, 404);
  await call(desk, readChat, session.token, 404);
  assert.deepEqual((await call(desk, undefined, session.token)).threads, []);
  await assign("coffee");
  const openStore = await call("shops/coffee?locale=en-US");
  assert.deepEqual(openStore.items, []);
  assert.equal(openStore.comments, 0);
  assert.equal(openStore.products.length, 1);
  assert.equal(openStore.products[0].name, copy.name);
  assert.equal(openStore.sections[0].items[0].name, "派");
  assert.deepEqual(
    openStore.sections[0].items[0].blocks,
    design.sections[0].items[0].blocks,
  );
  const product = await call("shops/coffee/products/brew?locale=en");
  assert.equal(product.priceMinor, 2900);
  const pie = "shops/coffee/items/pie/comments?sectionId=food",
    brew = "shops/coffee/items/brew/comments";
  await call(pie, { content: "喜欢" }, null, 401);
  await call(pie, { content: "  " }, session.token, 400);
  await call(pie, { content: "喜欢" }, session.token);
  assert.equal((await call(pie)).items[0].content, "喜欢");
  assert.equal((await call(brew)).items.length, 0);
  await call(brew, { content: "好喝" }, session.token);
  assert.equal((await call(brew)).items[0].content, "好喝");
  const shopReviews = "shops/coffee/reviews",
    fav = "shops/coffee/favorite",
    favorites = "me/store-favorites";
  await call(fav, { active: true }, null, 401, "PUT");
  for (const productId of [undefined, "brew", "brew"])
    await call(fav, { active: true, productId }, session.token, 200, "PUT");
  assert.equal(
    (await call(favorites, undefined, session.token)).items.length,
    2,
  );
  assert.equal((await call(favorites, undefined, owner.token)).items.length, 0);
  assert.equal((await call(brew, undefined, session.token)).saved, true);
  await call(
    fav,
    { active: false, productId: "brew" },
    session.token,
    200,
    "PUT",
  );
  assert.equal((await call(brew, undefined, session.token)).saved, false);
  assert.equal((await call(shopReviews, undefined, session.token)).saved, true);
  await call(
    fav,
    { active: true, productId: "secret" },
    session.token,
    404,
    "PUT",
  );
  const imgPath = "/api/v1/review-images";
  await upload("sample.mp4", session.token, 400, imgPath);
  const photos = [];
  for (let j = 0; j < 6; j++)
    photos.push((await upload("travel.png", session.token, 200, imgPath)).url);
  const review = { score: 5, content: "很好", images: photos, anonymous: true };
  await call(shopReviews, review, owner.token, 400);
  await call(
    shopReviews,
    { ...review, images: [...photos, storePhoto.url] },
    session.token,
    400,
  );
  await call(shopReviews, { ...review, score: 6 }, session.token, 400);
  await call(shopReviews, { ...review, score: 3 }, session.token);
  await call(brew, review, session.token);
  await call(pie, { ...review, score: 1 }, session.token);
  const rated = await call(brew);
  assert.equal(rated.rating, 5);
  assert.deepEqual(rated.items[0].images, photos);
  assert.equal(rated.items[0].author.id, "anonymous");
  assert.equal(rated.items[0].author.avatarUrl, null);
  assert.equal((await call(pie)).rating, 1);
  const allReviews = await call(shopReviews);
  assert.equal(allReviews.rating, 4);
  assert.equal(allReviews.total, 3);
  assert.equal(allReviews.items[0].productName, item.source.name);
  assert.equal((await call("shops/coffee")).rating, 4);
  assert.equal((await call("shops/coffee?locale=en-US")).rating, 4);
  assert.equal((await call("posts/coffee")).merchant.rating, 4);
  await call("shops/coffee/items/secret/comments", undefined, null, 404);
  await call(
    "shops/coffee/items/pie/comments?sectionId=other",
    undefined,
    null,
    404,
  );
  assert.deepEqual(product.blocks, copy.blocks);
  await call("shops/coffee/products/secret", undefined, null, 404);
  await call(
    "admin/store",
    { ...savedDesign, hours: "09:00–17:00" },
    owner.token,
    200,
    "PUT",
  );
  assert.equal(
    (await call("shops/coffee/products/brew?locale=ja")).name,
    source.name,
  );
  const stale = await call(storePath, undefined, owner.token);
  const coffee = boot.shops.find((s) => s.id === "coffee");
  await call("admin/shops", coffee, owner.token, 200, "PUT");
  await call("admin/store", stale, session.token, 409, "PUT");
  await assign(otherShop.id);
  await call(storePath, undefined, session.token, 403);
  await call("admin/store?shopId=" + otherShop.id, undefined, session.token);
  await assign(null);
  await call(storePath, undefined, session.token, 403);
  await call("admin/data", undefined, session.token, 403);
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
  const uid = session.userId;
  const usersPath = "admin/users";
  const adminRead = (path) => call(path, undefined, owner.token);
  const change = (action, expected = 200, userId = uid) =>
    call("admin/moderation", { userId, action }, owner.token, expected, "PUT");
  const directory = await adminRead(usersPath);
  assert.deepEqual(
    directory.items.map((x) => x.userId),
    [uid],
  );
  for (const term of ["READ", "reader@example.org", uid])
    assert.equal(
      (await adminRead(usersPath + "?q=" + encodeURIComponent(term))).total,
      1,
    );
  assert.equal((await adminRead(usersPath + "?q=admin")).total, 0);
  assert.equal((await adminRead(usersPath + "?page=2")).items.length, 0);
  await call(usersPath, undefined, session.token, 403);
  await change("ban", 404, owner.userId);
  await call(
    "admin/activity?kind=likes&userId=" + owner.userId,
    undefined,
    owner.token,
    404,
  );
  // Only the disposable test DB gets a user-authored article. Public posting stays disabled.
  const inbox = async (token) =>
    S.Messages.parse(await call("me/messages?limit=50", undefined, token))
      .items;
  const events = (await inbox(owner.token)).filter(
    (m) => m.postId === "integration",
  );
  assert.equal(events.filter((m) => m.kind === "post_like").length, 1);
  assert.equal(
    events.filter(
      (m) => m.kind === "post_comment" && m.commentId === posted.comment.id,
    ).length,
    1,
  );
  assert.ok(
    (await inbox(session.token)).some(
      (m) => m.kind === "comment_like" && m.commentId === posted.comment.id,
    ),
  );
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const testAccount = JSON.stringify({
    project_id: "trip-local",
    private_key: privateKey.export({ type: "pkcs8", format: "pem" }),
    client_email: "test@example.org",
  });
  await processPush(env.HYPERDRIVE.connectionString, testAccount);
  assert.equal(deliveries.find((m) => m.data.kind === "chat").data.chatId, cid);
  const counts = await call("me/messages/unread-count", undefined, owner.token);
  assert.ok(counts.likes > 0 && counts.comments > 0);
  assert.equal(counts.latestComment.postId, "integration");
  const likes = await call("me/messages?group=likes", undefined, owner.token);
  assert.ok(
    likes.items.length && likes.items.every((m) => m.group === "likes"),
  );
  const afterOne = await call(
    "me/messages/read-all?messageId=" + likes.items[0].id,
    {},
    owner.token,
    200,
    "PUT",
  );
  assert.equal(afterOne.likes, counts.likes - 1);
  assert.equal(afterOne.comments, counts.comments);
  const afterLikes = await call(
    "me/messages/read-all?group=likes",
    {},
    owner.token,
    200,
    "PUT",
  );
  assert.equal(afterLikes.likes, 0);
  assert.equal(afterLikes.comments, counts.comments);
  const receivedChat = await call(customer, undefined, owner.token);
  await call(
    consult,
    { type: "read", id: cid, through: receivedChat.lines.at(-1).id },
    owner.token,
  );
  assert.equal(
    (await call(customer, undefined, owner.token)).threads[0].unread,
    0,
  );
  assert.deepEqual(deliveries.map((m) => m.data.kind).sort(), [
    "chat",
    "post_comment",
    "post_like",
  ]);
  assert.ok(
    deliveries.every(
      (m) => m.token === device.token && !m.notification.body.includes("hello"),
    ),
  );
  const db = postgres(env.HYPERDRIVE.connectionString, { max: 1 });
  let viewProof, eventProof;
  try {
    assert.equal(
      (await db`select * from trip.push_jobs where attempts=1 and due_at>now()`)
        .length,
      1,
    );
    [{ id: viewProof }] =
      await db`insert into trip.views(post_id,user_id,created_at) values('integration',${uid},now()-interval '4 seconds') returning id`;
    [{ id: eventProof }] =
      await db`insert into trip.impressions(campaign_id,post_id,user_id,local_day,created_at) values('paid','integration',${uid},current_date,now()-interval '3 seconds') returning id`;
    await db`insert into trip.articles(id,region_id,author_id,title,place,blocks,published_at) values('reader-post','sz',${uid},'Reader post','','[]',now())`;
  } finally {
    await db.end();
  }
  for (let pass = 0; pass < 2; pass++) {
    await call("posts/integration/view", { proof: viewProof }, session.token);
    await call(
      "posts/integration/impression",
      { proof: eventProof },
      session.token,
    );
  }
  const settled = await readAdmin();
  assert.equal(settled.shops.find((s) => s.id === "coffee").lockedMinor, 1998);
  await adminRead("admin/navigation");
  await call("posts/integration/comments?sort=hot");
  await call("me/saved", undefined, session.token);
  await call("me/messages", undefined, session.token);
  await call("me/messages/unread-count", undefined, session.token);
  await call("me/messages/read-all", {}, session.token, 200, "PUT");
  for (const kind of ["likes", "saves", "articles", "comments"]) {
    const page = await adminRead(
      "admin/activity?kind=" + kind + "&userId=" + uid,
    );
    assert.equal(page.total, 1);
    assert.equal(
      page.items[0].postId,
      kind === "articles" ? "reader-post" : "integration",
    );
    if (kind === "comments") assert.equal(page.items[0].content, "hello");
  }
  const rich = {
    content: "一起去吧",
    images: photos,
    mentionIds: [owner.userId],
    replyToId: posted.comment.id,
  };
  const reply = (body, status = 200, token = session.token) =>
    call(
      "posts/integration/comments",
      body,
      token,
      status,
      "POST",
      "rich-reply",
    );
  await reply(rich, 400);
  const direct = await call(
    "posts/integration/comments",
    { content: "@阿旅 早上好", mentionIds: [owner.userId] },
    session.token,
    200,
    "POST",
    "non-follow",
  );
  assert.equal(direct.comment.mentions[0].id, owner.userId);
  await call(
    "comments/" + direct.comment.id,
    undefined,
    session.token,
    200,
    "DELETE",
  );
  await call(followPath, { active: true }, session.token, 200, "PUT");
  await reply({ ...rich, images: [...photos, photos[0]] }, 400);
  await reply({ ...rich, images: [photos[0], photos[0]] }, 400);
  await reply({ ...rich, mentionIds: [] }, 400, owner.token);
  const resultReply = await reply(rich);
  assert.equal((await reply(rich)).comment.id, resultReply.comment.id);
  await reply({ ...rich, images: [] }, 400);
  const received = (await call("comments/" + posted.comment.id + "/replies"))
    .items[0];
  assert.deepEqual(received.images, photos);
  for (let i = 0; i < 3; i++)
    await call(
      "posts/integration/comments",
      { content: "nested " + i, replyToId: received.id },
      session.token,
      200,
      "POST",
      "nested-" + i,
    );
  await call(
    "comments/" + received.id + "/like",
    { active: true },
    owner.token,
    200,
    "PUT",
  );
  const [thread] = S.Comments.parse(
    await call(
      "posts/integration/comments?sort=latest",
      undefined,
      owner.token,
    ),
  ).items;
  assert.equal(thread.replyCount, 4);
  assert.equal(thread.topReplies.length, 3);
  assert.equal(thread.topReplies[0].id, received.id);
  assert.equal(thread.topReplies[0].viewer.liked, true);
  assert.deepEqual(thread.topReplies[0].images, photos);
  const tail = await call(
    "comments/" + posted.comment.id + "/replies?cursor=3",
  );
  assert.equal(tail.items.length, 1);
  assert.equal(
    new Set([...thread.topReplies, ...tail.items].map((r) => r.id)).size,
    4,
  );
  assert.equal(received.mentions[0].id, owner.userId);
  const removeComment = (id, token, status = 200) =>
    call("comments/" + id, undefined, token, status, "DELETE");
  await removeComment(received.id, undefined, 401);
  await removeComment(received.id, owner.token, 404);
  await removeComment(received.id, session.token);
  await removeComment(received.id, session.token, 404);
  const remaining = (await call("comments/" + thread.id + "/replies")).items;
  assert.equal(remaining.length, 3);
  assert.ok(remaining.every((row) => row.replyTo.commentId === thread.id));
  const child = await call(
    "posts/integration/comments",
    { content: "nested in removed thread", replyToId: remaining[0].id },
    owner.token,
    200,
    "POST",
    "thread-child",
  );
  const removeThread = (id, token, status = 200) =>
    call("comments/" + id + "/thread", undefined, token, status, "DELETE");
  await removeThread(thread.id, undefined, 401);
  await removeThread(thread.id, owner.token, 404);
  await removeThread(child.comment.id, owner.token, 404);
  const separate = await call(
    "posts/integration/comments",
    { content: "separate thread" },
    owner.token,
    200,
    "POST",
    "separate-root",
  );
  for (const row of [thread, child.comment])
    await call(
      "comments/" + row.id + "/like",
      { active: true },
      session.token,
      200,
      "PUT",
    );
  await removeThread(thread.id, session.token);
  await removeThread(thread.id, session.token, 404);
  assert.deepEqual(
    (await call("posts/integration/comments")).items.map((row) => row.id),
    [separate.comment.id],
  );
  assert.equal(
    (await call("comments/" + thread.id + "/replies")).items.length,
    0,
  );
  await removeComment(child.comment.id, owner.token, 404);
  await removeComment(separate.comment.id, owner.token);
  await call(
    brew,
    { ...review, anonymous: false, mentionIds: rich.mentionIds },
    session.token,
  );
  assert.equal((await call(brew)).items[0].mentions[0].id, owner.userId);
  await call(followPath, { active: false }, session.token, 200, "PUT");
  await change("mute");
  await call(shopReviews, review, session.token, 403);
  await upload("travel.png", session.token, 403, imgPath);
  assert.equal((await adminRead(usersPath)).items[0].muted, true);
  assert.equal(
    (
      await call(
        "posts/integration/comments",
        { content: "blocked" },
        session.token,
        403,
      )
    ).code,
    "MUTED",
  );
  await call(
    "posts/integration/comments",
    { content: "blocked", replyToId: posted.comment.id },
    session.token,
    403,
  );
  await change("unmute");
  await send();
  await change("ban");
  assert.equal(
    (await call("auth/me", undefined, session.token, 401)).code,
    "BANNED",
  );
  await call(
    "posts/integration/like",
    { active: false },
    session.token,
    401,
    "PUT",
  );
  await change("unban");
  assert.equal((await call("auth/me", undefined, session.token)).userId, uid);
  const places = "admin/regions";
  const country = {
    kind: "country",
    id: "test-country",
    name: "测试国",
    translations: { en: "Country" },
    languages: ["en", "zh"],
  };
  const city = {
    kind: "city",
    countryId: country.id,
    id: "test-city",
    name: "测试城",
    translations: { en: "City" },
    languages: [],
    lat: 1,
    lng: 2,
    radiusKm: 10,
  };
  const area = {
    kind: "area",
    cityId: city.id,
    id: "test-area",
    name: "测试区",
    translations: { en: "District" },
    languages: [],
  };
  const drop = (item, status = 200) =>
    call(
      places + "?kind=" + item.kind + "&id=" + item.id,
      undefined,
      owner.token,
      status,
      "DELETE",
    );
  await call(places, { ...country, translations: {} }, owner.token, 400);
  await call(places, country, owner.token);
  await call("admin/languages?code=zh", undefined, owner.token, 409, "DELETE");
  await call(places, country, owner.token, 409);
  await call(places, { ...city, lat: 95 }, owner.token, 400);
  await call(places, city, owner.token);
  await call(places, area, owner.token);
  for (const item of [country, city, area])
    await call(
      places,
      { ...item, name: item.name + "改" },
      owner.token,
      200,
      "PUT",
    );
  const all = await adminRead(places);
  for (const item of [country, city, area])
    assert.equal(
      all.find((x) => x.kind === item.kind && x.id === item.id).name,
      item.name + "改",
    );
  const nearby = await call("regions?locale=en-US&lat=1&lng=2");
  assert.equal(nearby.locatedId, city.id);
  const translated = nearby.items.find((x) => x.id === area.id);
  assert.deepEqual(
    [translated.country, translated.city, translated.name],
    ["Country", "City", "District"],
  );
  const fallback = (await call("regions?locale=zh")).items.find(
    (x) => x.id === area.id,
  );
  assert.deepEqual(
    [fallback.country, fallback.city, fallback.name],
    ["测试国改", "测试城改", "测试区改"],
  );
  assert.equal((await call("regions?locale=ja&lat=1&lng=2")).locatedId, null);
  assert.equal((await call("regions?locale=en&lat=1&lng=3")).locatedId, null);
  const cn = all.find((x) => x.kind === "country" && x.id === "cn");
  await call(places, { ...cn, languages: ["zh"] }, owner.token, 200, "PUT");
  assert.equal(
    (await call("home/config?regionId=sz&locale=en")).channels.length,
    0,
  );
  assert.ok(
    (await call("home/config?regionId=sz&locale=zh-CN")).channels.length > 0,
  );
  assert.equal(
    (await call("feed?regionId=sz&mode=city&locale=en")).items.length,
    0,
  );
  await call("posts/integration?locale=en", undefined, null, 404);
  await call(places, cn, owner.token, 200, "PUT");
  assert.match(
    (await call("posts/integration?locale=en")).publishRegion,
    /Shenzhen/,
  );
  await drop({ kind: "area", id: "sz" }, 409);
  await drop(country, 409);
  await drop(city, 409);
  await drop(area);
  await drop(city);
  await drop(country);
  assert.ok(!(await adminRead(places)).some((x) => x.id.startsWith("test-")));

  const entry = {
    name: "审阅",
    email: reader.user.email.toUpperCase(),
    role: "reviewer",
    enabled: true,
  };
  await call(staff, undefined, session.token, 403);
  await call(staff, { ...entry, role: "invalid" }, owner.token, 400);
  await call(
    staff,
    { ...entry, email: admin.user.email },
    owner.token,
    409,
    "PUT",
  );
  await call(staff, entry, owner.token);
  await call(staff, entry, owner.token, 409);
  assert.equal((await adminRead(usersPath)).total, 0);
  await change("ban", 404);
  await call("admin/data", undefined, session.token, 403);
  const challenge2 = await call("auth/code", {
    channel: "email",
    address: reader.user.email,
  });
  const reviewer = await call("auth/verify", {
    client: "admin",
    challengeId: challenge2.challengeId,
    code: "123456",
  });
  assert.equal(reviewer.nickname, "Reader");
  assert.ok(Math.abs(reviewer.expiresAt - Date.now() - 7 * 86400000) < 10000);
  const roster = S.StaffList.parse(await call(staff, undefined, owner.token));
  assert.ok(roster.some((x) => x.email === reader.user.email && x.claimed));
  const limited = await call("admin/data", undefined, reviewer.token);
  assert.equal(limited.operator.role, "reviewer");
  assert.ok(limited.articles.length);
  for (const key of ["users", "receipts", "campaigns", "metrics"])
    assert.deepEqual(limited[key], []);
  assert.ok(limited.shops.every((x) => !x.balanceMinor && !x.lockedMinor));
  await call(navPath, section, reviewer.token, 403, "PUT");
  await call("admin/languages", { code: "fr" }, reviewer.token, 403);
  await call("admin/translations", {}, reviewer.token, 403);
  await call(
    "admin/translations?postId=integration",
    undefined,
    reviewer.token,
  );
  await call(staff, undefined, reviewer.token, 403);
  await call(usersPath, undefined, reviewer.token, 403);
  await call(places, undefined, reviewer.token, 403);
  await call(
    "admin/moderation",
    { userId: uid, action: "mute" },
    reviewer.token,
    403,
    "PUT",
  );
  await call("admin/articles", draft, reviewer.token, 403, "PUT");
  await call("admin/credits", credit, reviewer.token, 403);
  await call("admin/media", {}, reviewer.token, 403);
  await call(chatPath, undefined, reviewer.token, 403);
  const switchRole = (role, shopId) =>
    call(staff, { ...entry, role, shopId }, owner.token, 200, "PUT");
  await switchRole("support");
  assert.deepEqual(
    (await call("admin/data", undefined, reviewer.token)).shops,
    [],
  );
  await call(chatPath, undefined, reviewer.token);
  await call(storePath, undefined, reviewer.token, 403);
  await call(desk, { ...replyChat, key: crypto.randomUUID() }, reviewer.token);
  await call(
    consult,
    { ...replyChat, key: crypto.randomUUID(), text: "one" },
    owner.token,
  );
  const firstNew = (await call(chatPath, undefined, reviewer.token)).lines.at(
    -1,
  );
  await call(
    consult,
    { ...replyChat, key: crypto.randomUUID(), text: "two" },
    owner.token,
  );
  await call(desk, { ...readChat, through: firstNew.id }, reviewer.token);
  assert.equal(
    (await call(chatPath, undefined, reviewer.token)).threads[0].unread,
    1,
  );
  await switchRole("merchant", otherShop.id);
  await call(chatPath, undefined, reviewer.token, 404);
  await call(storePath, undefined, reviewer.token, 403);
  await switchRole("merchant", "coffee");
  await call(chatPath, undefined, reviewer.token);
  await call(storePath, undefined, reviewer.token);
  const merchantDesign = await call(storePath, undefined, reviewer.token);
  await call("admin/store", merchantDesign, reviewer.token, 200, "PUT");
  await call("admin/store", otherDesign, reviewer.token, 403, "PUT");
  await switchRole("super_admin");
  await call(staff, undefined, reviewer.token);
  await call(
    staff,
    { ...entry, name: "运营", role: "admin" },
    owner.token,
    200,
    "PUT",
  );
  await call(chatPath, undefined, reviewer.token);
  await call(desk, { ...replyChat, key: crypto.randomUUID() }, reviewer.token);
  const anchor = (await call(customer, undefined, owner.token)).lines.at(-1).id;
  const since = customer + "&after=" + anchor;
  assert.deepEqual((await call(since, undefined, owner.token)).lines, []);
  await call(since, undefined, session.token, 404);
  await call(since + "&before=" + anchor, undefined, owner.token, 400);
  await call(consult + "?after=" + anchor, undefined, owner.token, 400);
  const pageDb = postgres(env.HYPERDRIVE.connectionString, { max: 1 });
  try {
    await pageDb`insert into trip.chat_lines(chat,sender,staff,body,request_id) select ${cid},${owner.userId},false,i::text,gen_random_uuid() from generate_series(1,55)i`;
  } finally {
    await pageDb.end();
  }
  const delta = await call(since, undefined, owner.token);
  assert.equal(delta.after, anchor);
  assert.equal(delta.more, true);
  assert.deepEqual(
    delta.lines.map((l) => l.text),
    Array.from({ length: 50 }, (_, i) => String(i + 1)),
  );
  const delta2 = await call(
    customer + "&after=" + delta.lines.at(-1).id,
    undefined,
    owner.token,
  );
  assert.equal(delta2.more, false);
  assert.deepEqual(
    delta2.lines.map((l) => l.text),
    ["51", "52", "53", "54", "55"],
  );
  const resetPage = await call(
    customer + "&after=" + crypto.randomUUID(),
    undefined,
    owner.token,
  );
  assert.equal(resetPage.after, undefined);
  assert.equal(resetPage.lines.at(-1).text, "55");
  const latest = await call(customer, undefined, owner.token);
  assert.equal(latest.more, true);
  assert.equal(latest.lines.length, 50);
  const page = await call(
    customer + "&before=" + latest.lines[0].id,
    undefined,
    owner.token,
  );
  assert.equal(page.more, false);
  assert.equal(page.lines.at(-1).text, "5");
  assert.equal(latest.lines[0].text, "6");
  assert.equal(page.lines[0].id, history.lines[0].id);
  const operations = await call("admin/data", undefined, reviewer.token);
  assert.deepEqual(operations.operator, { name: "运营", role: "admin" });
  assert.ok(operations.receipts.length);
  await call(storePath, undefined, reviewer.token);
  await call("admin/store?shopId=" + otherShop.id, undefined, reviewer.token);
  const registry = "admin/languages";
  await call(registry, { code: "de" }, reviewer.token);
  await call(registry + "?code=de", undefined, reviewer.token, 200, "DELETE");
  await call(registry + "?code=en", undefined, owner.token, 409, "DELETE");
  await call(registry, { code: "FR" }, owner.token);
  await call(registry, { code: "fr" }, owner.token, 409);
  assert.ok(
    (await call(registry, undefined, reviewer.token)).some(
      (x) => x.code === "fr",
    ),
  );
  assert.equal(
    (
      await call(
        "admin/translate-place",
        { name: "深圳", code: "fr" },
        reviewer.token,
      )
    ).name,
    "FR 深圳",
  );
  const path = "admin/translations";
  const get = async () =>
    S.Translations.parse(
      await call(path + "?postId=integration", undefined, owner.token),
    );
  const french = (data) => data.items.find((item) => item.code === "fr");
  const data = await get();
  const key = {
    postId: "integration",
    code: "fr",
    version: data.version,
    revision: null,
  };
  await call(path, key, reviewer.token);
  await call(path, key, reviewer.token, 409);
  assert.equal(french(await get()).status, "queued");
  const work = (ai) => processTranslations(env.HYPERDRIVE.connectionString, ai);
  await work(env.AI);
  const result = french(await get());
  assert.equal(result.status, "translated");
  const localized = await call("posts/integration?locale=fr-CA");
  assert.equal(localized.title, "FR Integration");
  assert.equal(localized.blocks[1].value, "FR Mixed media");
  assert.deepEqual(localized.media, detail.media);
  await call(path, { ...key, revision: result.revision }, owner.token);
  const before = french(await get());
  const edit = {
    ...key,
    revision: before.revision,
    content: { ...result.content, title: "Voyage", texts: ["Bonjour"] },
  };
  let updated = false;
  await work({
    async run(...args) {
      if (!updated) {
        updated = true;
        await call(path, edit, reviewer.token, 200, "PUT");
      }
      return env.AI.run(...args);
    },
  });
  assert.equal(updated, true);
  await call(path, edit, reviewer.token, 409, "PUT");
  assert.equal(french(await get()).status, "manual");
  assert.equal((await call("posts/integration?locale=fr")).body, "Bonjour");
  await call(registry + "?code=fr", undefined, owner.token, 200, "DELETE");
  assert.equal((await call("posts/integration?locale=fr")).title, draft.title);
  await call(registry, { code: "fr" }, owner.token);
  assert.equal((await call("posts/integration?locale=fr")).title, "Voyage");
  await call(
    "admin/articles",
    { ...draft, title: "New title", publish: true },
    owner.token,
    200,
    "PUT",
  );
  assert.equal(french(await get()).status, "stale");
  assert.equal((await call("posts/integration?locale=fr")).title, "New title");
  await call(staff, undefined, reviewer.token);
  await call(
    staff,
    { ...entry, role: "admin", name: "值班" },
    reviewer.token,
    200,
    "PUT",
  );
  await call(
    staff,
    { ...entry, role: "super_admin" },
    reviewer.token,
    403,
    "PUT",
  );
  await call(
    staff,
    { ...entry, role: "admin", enabled: false },
    reviewer.token,
    403,
    "PUT",
  );
  await call(staff, entry, reviewer.token, 403, "PUT");
  await call(
    staff,
    { ...entry, email: "other@example.org", role: "admin" },
    reviewer.token,
    403,
  );
  assert.equal((await adminRead(usersPath)).total, 0);
  await call(staff, { ...entry, enabled: false }, owner.token, 200, "PUT");
  await call("admin/data", undefined, reviewer.token, 403);
  assert.equal((await call("auth/me", undefined, reviewer.token)).admin, false);
  const rootNotice = await call(
    "posts/coffee/comments",
    { content: "test root" },
    session.token,
    200,
    "POST",
    "push-root",
  );
  const replyNotice = await call(
    "posts/coffee/comments",
    { content: "reply notice", replyToId: rootNotice.comment.id },
    owner.token,
    200,
    "POST",
    "push-test",
  );
  assert.ok(
    (await inbox(session.token)).some(
      (m) =>
        m.kind === "comment_reply" && m.commentId === replyNotice.comment.id,
    ),
  );
  await verifyFeed(call, env.HYPERDRIVE.connectionString, owner, session);
  await call("auth/logout", {}, owner.token);
  const devices = postgres(env.HYPERDRIVE.connectionString, { max: 1 });
  try {
    assert.equal((await devices`select * from trip.push_jobs`).length, 0);
  } finally {
    await devices.end();
  }
  await call("auth/logout", {}, session.token);
});
