import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { classify, adminAdditionsOnly } from "./changes.mjs";
import { chooseRelease, hasBase, needsSimulator } from "./revopush.mjs";

test("only dev push deploys and matrix branches match scanner", () => {
  const workflow = parse(
    readFileSync(
      new URL("../.github/workflows/dev.yml", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(workflow.on.push.branches, ["dev"]);
  for (const job of ["web", "mobile"]) {
    assert.ok(
      workflow.jobs[job].strategy.matrix.include.includes("outputs." + job),
    );
  }
});

const targets = ["admin", "backend", "android", "ios"];
const affected = (...paths) => targets.filter((t) => classify(t, paths).deploy);
test("Android packaging changes rebuild the APK even without app changes", () => {
  assert.deepEqual(affected("ci/android.sh"), ["android"]);
  assert.equal(classify("android", ["ci/android.sh"]).native, true);
});
test("simulator fallback is isolated to unsigned iOS native builds", () => {
  assert.deepEqual(affected("ci/ios-simulator.sh"), ["ios"]);
  assert.equal(classify("ios", ["ci/ios-simulator.sh"]).native, true);
  assert.equal(needsSimulator("ios", "native", false), true);
  assert.equal(needsSimulator("ios", "native", true), false);
  assert.equal(needsSimulator("ios", "ota", false), false);
  assert.equal(needsSimulator("android", "native", false), false);
});
test("isolate deployments, including both halves of cross-directory renames", () => {
  assert.deepEqual(affected("admin/src/App.tsx"), ["admin"]);
  assert.deepEqual(affected("backend/src/app.ts"), ["backend"]);
  assert.deepEqual(affected("backend/a.ts", "admin/a.ts"), [
    "admin",
    "backend",
  ]);
  assert.deepEqual(affected("contract/src/routes.ts"), targets);
  assert.deepEqual(
    affected("README.md", "app/README.md", "design/logo.png"),
    [],
  );
  assert.deepEqual(affected("app/src/Home.tsx"), ["android", "ios"]);
});
test("shared dependency changes release all four consumers", () => {
  for (const path of [
    "contract/src/schemas.ts",
    "contract/generated/openapi.json",
    "contract/package.json",
    "packages/ui/index.ts",
    "shared/lib.ts",
    "assets/logo.png",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
  ]) {
    assert.deepEqual(affected(path), targets, path);
  }
  assert.equal(classify("ios", ["contract/package.json"]).native, true);
  assert.equal(classify("android", ["shared/lib.ts"]).native, false);
});
test("native changes are platform specific or shared", () => {
  assert.deepEqual(affected("app/ios/Podfile"), ["ios"]);
  assert.deepEqual(affected("app/android/build.gradle"), ["android"]);
  for (const path of [
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "app/plugins/a.js",
    "app/assets/icon.png",
    "app/app.config.ts",
    "app/package.json",
    "app/modules/a.swift",
  ]) {
    assert.equal(classify("ios", [path]).native, true, path);
  }
  assert.equal(
    classify("android", ["app/App.tsx", "contract/src/routes.ts"]).native,
    false,
  );
});
test("OTA requires compatible identity and confirmed exact baseline", async () => {
  const previous = { identity: "same", build: "103" };
  const unexpected = () => assert.fail("no baseline lookup needed");
  assert.equal(await chooseRelease({}, "same", false, unexpected), "native");
  assert.equal(
    await chooseRelease(previous, "changed", false, unexpected),
    "native",
  );
  assert.equal(
    await chooseRelease(previous, "same", true, unexpected),
    "native",
  );
  assert.equal(
    await chooseRelease(previous, "same", false, () => false),
    "native",
  );
  assert.equal(
    await chooseRelease(previous, "same", false, (b) => b === "103"),
    "ota",
  );
});
test("missing baseline differs from authentication, network and server errors", async () => {
  const lookup = (request) =>
    hasBase("https://example.org", "token", "0.1.0", "103", request);
  assert.equal(
    await lookup((url) => {
      assert.match(url, /basebundle\?appVersion=0.1.0&buildNumber=103$/);
      return Response.json({
        basebundle: { bundleBlobUrl: "https://example.org/base" },
      });
    }),
    true,
  );
  assert.equal(await lookup(() => new Response(null, { status: 404 })), false);
  for (const status of [401, 403, 429, 500]) {
    await assert.rejects(lookup(() => new Response(null, { status })));
  }
  await assert.rejects(lookup(() => Response.json({})));
  await assert.rejects(lookup(() => Promise.reject(Error("network"))));
});

test("standalone admin additions preserve mobile dependencies", () => {
  const base = {
    importers: {
      admin: { dependencies: {} },
      app: { dependencies: { native: { version: "1" } } },
    },
    packages: { "native@1": {} },
    snapshots: { "native@1": {} },
  };
  const next = structuredClone(base);
  next.importers.admin.dependencies.web = { version: "2" };
  next.packages["web@2"] = { resolution: { integrity: "new" } };
  next.snapshots["web@2"] = {};
  const eligible = () =>
    adminAdditionsOnly(JSON.stringify(base), JSON.stringify(next));
  assert.equal(eligible(), true);
  next.importers.app.dependencies.native.version = "2";
  assert.equal(eligible(), false);
  next.importers.app.dependencies.native.version = "1";
  next.snapshots["native@1"].dependencies = { peer: "2" };
  assert.equal(eligible(), false);
});
