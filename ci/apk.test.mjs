import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chooseRelease } from "./revopush.mjs";

test("Android can build without a publisher and never treats APK-only as a baseline", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "apk-plan-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const output = join(dir, "output");
  execFileSync(process.execPath, ["ci/revopush.mjs", "plan"], {
    cwd: new URL("../", import.meta.url),
    env: {
      ...process.env,
      PLATFORM: "android",
      REVOPUSH_APP: "test",
      REVOPUSH_ANDROID_KEY: "test",
      REVOPUSH_ACCESS_KEY: "",
      GITHUB_RUN_NUMBER: "23",
      GITHUB_RUN_ATTEMPT: "2",
      GITHUB_OUTPUT: output,
      GITHUB_ENV: join(dir, "env"),
      PREVIOUS: "{}",
    },
  });
  const plan = readFileSync(output, "utf8");
  assert.match(plan, /^mode=native/);
  const previous = JSON.parse(plan.split("state=")[1]);
  assert.equal(previous.mode, "apk-only");
  assert.equal(previous.build, "2302");
  assert.equal(
    await chooseRelease(previous, "new", false, assert.fail),
    "native",
  );
});
