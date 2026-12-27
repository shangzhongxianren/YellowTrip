import assert from "node:assert/strict";
import { test } from "node:test";

test("reload, temporary auth failure, permission change and revocation", async (t) => {
  const storage = new Map();
  Object.assign(globalThis, {
    window: globalThis,
    location: new URL("https://admin.example.org/regions"),
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => storage.set(k, v),
      getItem: (k) => storage.get(k) ?? null,
      removeItem: (k) => storage.delete(k),
    },
  });
  const persisted = new Map();
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      setItem: (k, v) => persisted.set(k, v),
      getItem: (k) => persisted.get(k) ?? null,
      removeItem: (k) => persisted.delete(k),
    },
  });
  const identity = {
    userId: "owner",
    nickname: "Owner",
    avatar: null,
    admin: true,
  };
  const session = {
    ...identity,
    token: "yt1_test",
    expiresAt: Date.now() + 60000,
  };
  let status = 200;
  let merchant = false;
  t.mock.method(globalThis, "fetch", async (req) => {
    const path = new URL(req.url).pathname;
    if (path.endsWith("/verify")) return Response.json(session);
    assert.equal(req.headers.get("Authorization"), "Bearer yt1_test");
    if (path.endsWith("/renew"))
      return Response.json({ expiresAt: Date.now() + 7 * 86400000 });
    if (path.endsWith("/logout")) return Response.json({});
    if (status === 200 && path.endsWith("/data"))
      return Response.json({
        identity,
        operator: merchant
          ? { role: "merchant", name: "Owner", shopId: "coffee" }
          : { role: "admin", name: "Owner" },
        shops: [],
        articles: [],
        users: [],
        metrics: [],
        campaigns: [],
        receipts: [],
      });
    return Response.json(identity, { status });
  });
  const api = await import("../src/api.ts");
  const state = api.useSession.getState;
  t.after(api.logout);
  const reload = async (code) => {
    status = code;
    api.useSession.setState({ session: undefined });
    await api.restore();
  };
  await api.verify("challenge", "123456");
  assert.equal(persisted.size, 1);
  storage.clear();
  await reload(200);
  assert.ok(state().session.expiresAt > Date.now() + 6 * 86400000);
  assert.equal(
    api.queryClient.getQueryData(["admin", "owner"]).identity.userId,
    "owner",
  );
  assert.equal(
    globalThis.fetch.mock.calls.filter((x) =>
      x.arguments[0].url.endsWith("/auth/me"),
    ).length,
    0,
  );
  assert.equal(state().session.userId, "owner");
  await reload(503);
  assert.equal(state().session, undefined);
  assert.equal(state().retryRestore, true);
  await reload(200);
  status = 403;
  await api.client.GET("/api/v1/admin/staff");
  assert.equal(state().session.userId, "owner");
  assert.equal(state().permissionRevision, 1);
  await api.client.GET("/api/v1/admin/data");
  assert.equal(state().session, undefined);
  assert.equal(storage.size, 0);
  assert.equal(persisted.size, 0);
  assert.equal(api.queryClient.getQueryData(["admin", "owner"]), undefined);
  status = 200;
  await api.verify("challenge", "123456");
  identity.admin = false;
  merchant = true;
  await reload(200);
  assert.equal(state().session.userId, "owner");
  assert.equal(
    api.queryClient.getQueryData(["admin", "owner"]).operator.shopId,
    "coffee",
  );
  await reload(401);
  assert.equal(state().session, undefined);
  assert.equal(state().retryRestore, false);
  assert.equal(storage.size, 0);
});
