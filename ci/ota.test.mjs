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
  t.mock.timers.tick(4000);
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
