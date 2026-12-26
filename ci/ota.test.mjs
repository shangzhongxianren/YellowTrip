import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { startLaunchUpdate, downloadStatus } from "../app/src/ota.ts";

test("dev only references platform-specific Staging keys", () => {
  const yaml = readFileSync(
    new URL("../.github/workflows/dev.yml", import.meta.url),
    "utf8",
  );
  for (const platform of ["IOS", "ANDROID"]) {
    assert.ok(yaml.includes("REVOPUSH_" + platform + "_STAGING_KEY"));
  }
  assert.doesNotMatch(yaml, /REVOPUSH_\w+_PRODUCTION_KEY/);
});

test("OTA progress handles missing totals and clamps percentages", () => {
  assert.equal(downloadStatus(64, 100).percent, 64);
  assert.equal(downloadStatus(1, 0).percent, undefined);
  assert.equal(downloadStatus(150, 100).percent, 100);
});

test("slow OTA exits once and ignores later callbacks", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let report;
  const events = [];
  startLaunchUpdate(
    (cb) => {
      report = cb;
      return new Promise(() => {});
    },
    (s) => events.push(s.message),
    () => events.push("home"),
  );
  report({ message: "checking" });
  t.mock.timers.tick(8000);
  report({ message: "late" });
  assert.deepEqual(events, ["checking", "home"]);
});

test("disabled OTA skips the wait and offline errors allow startup", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const finish = () => events.push("home");
  startLaunchUpdate(() => undefined, assert.fail, finish);
  assert.deepEqual(events, ["home"]);
  startLaunchUpdate(
    () => Promise.reject(Error("offline")),
    (s) => events.push(s.message),
    finish,
  );
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(650);
  assert.deepEqual(events, ["home", "更新暂不可用，继续使用当前版本", "home"]);
});

test("new runtime goes directly to the mounted home without replaying launch status", async () => {
  const events = [];
  startLaunchUpdate(
    async () => "applied",
    assert.fail,
    () => events.push("home"),
  );
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ["home"]);
});

test("a slow native handoff cannot restart after the launch deadline", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const frame = Promise.withResolvers();
  startLaunchUpdate(
    async () => async (stillLaunching) => {
      await frame.promise;
      if (stillLaunching()) events.push("restart");
    },
    () => {},
    () => events.push("home"),
  );
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(5000);
  frame.resolve();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(events, ["home"]);
});

test("an active download can outlast the check and reloads before home", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const events = [];
  const pending = Promise.withResolvers();
  let progress;
  startLaunchUpdate(
    (report) => {
      progress = report;
      return pending.promise;
    },
    (s) => events.push(s.message),
    () => events.push("home"),
  );
  t.mock.timers.tick(7000);
  progress(downloadStatus(1, 2));
  t.mock.timers.tick(12000);
  progress({ message: "正在安装更新", phase: "install" });
  pending.resolve(() => events.push("reload"));
  await new Promise((resolve) => setImmediate(resolve));
  t.mock.timers.tick(650);
  assert.deepEqual(events, [
    "正在下载更新",
    "正在安装更新",
    "正在启用最新版本",
    "reload",
  ]);
  t.mock.timers.tick(4350);
  assert.equal(events.at(-1), "home");
});

for (const reason of ["timeout", "unmount", "stall", "limit"]) {
  test("never reload after launch closes: " + reason, async (t) => {
    t.mock.timers.enable({ apis: ["setTimeout"] });
    const events = [];
    const pending = Promise.withResolvers();
    let progress;
    const close = startLaunchUpdate(
      (report) => {
        progress = report;
        return pending.promise;
      },
      () => {},
      () => events.push("home"),
    );
    if (reason === "unmount") close();
    else if (reason === "timeout") t.mock.timers.tick(8000);
    else if (reason === "stall") {
      progress(downloadStatus(1, 2));
      t.mock.timers.tick(15000);
    } else {
      for (let i = 0; i < 6; i++) {
        progress(downloadStatus(i, 10));
        t.mock.timers.tick(10000);
      }
    }
    pending.resolve(() => events.push("reload"));
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepEqual(events, reason === "unmount" ? [] : ["home"]);
  });
}
