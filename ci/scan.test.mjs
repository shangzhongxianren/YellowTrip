import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
  renameSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:http";
import { promisify } from "node:util";
import { execFile } from "node:child_process";

test("independent checkpoints recover skipped pushes and detect renames", async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "dev-scan-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "dev");
  const commit = () => {
    git("add", ".");
    git(
      "-c",
      "user.email=test@example.org",
      "-c",
      "user.name=test",
      "-c",
      "commit.gpgsign=false",
      "commit",
      "-qm",
      "test",
    );
    return git("rev-parse", "HEAD");
  };
  for (const dir of ["app", "admin", "backend"]) {
    mkdirSync(join(cwd, dir));
    writeFileSync(join(cwd, dir, "index.ts"), dir);
  }
  writeFileSync(join(cwd, "admin/package.json"), "{}");
  const first = commit();
  renameSync(join(cwd, "admin/index.ts"), join(cwd, "backend/moved file.ts"));
  const second = commit();
  writeFileSync(join(cwd, "app/index.ts"), "updated");
  let sha = commit();
  const checkpoints = {};
  const api = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const target = url.searchParams.get("environment")?.slice(4);
    const record = checkpoints[target];
    res.end(
      JSON.stringify(
        target
          ? record
            ? [{ sha: record, payload: { build: "101" } }]
            : []
          : { object: { sha } },
      ),
    );
  });
  await new Promise((resolve) => api.listen(0, "127.0.0.1", resolve));
  t.after(() => api.close());
  async function plan(enableIos = false) {
    const output = join(cwd, "out");
    writeFileSync(output, "");
    await promisify(execFile)(
      process.execPath,
      [fileURLToPath(new URL("./state.mjs", import.meta.url)), "plan"],
      {
        cwd,
        env: {
          ...process.env,
          GH_TOKEN: "fixture",
          ENABLE_IOS_RELEASE: String(enableIos),
          GITHUB_REF: "refs/heads/dev",
          GITHUB_SHA: sha,
          GITHUB_OUTPUT: output,
          GITHUB_API_URL: "http://127.0.0.1:" + api.address().port,
        },
      },
    );
    return readFileSync(output, "utf8")
      .trim()
      .split("\n")
      .flatMap((line) => JSON.parse(line.slice(line.indexOf("=") + 1)));
  }
  assert.deepEqual(
    (await plan(true)).map((job) => job.target),
    ["admin", "backend", "android", "ios"],
  );
  Object.assign(checkpoints, {
    admin: first,
    backend: first,
    android: second,
    ios: sha,
  });
  const pending = await plan();
  assert.deepEqual(
    pending.map((job) => job.target),
    ["admin", "backend", "android"],
  );
  assert.equal(pending[2].previous.build, "101");
  Object.assign(checkpoints, { admin: second, backend: second, android: sha });
  assert.deepEqual(await plan(), []);
  git(
    "-c",
    "user.name=test",
    "-c",
    "user.email=test@example.org",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--allow-empty",
    "-qm",
    "test [deploy all]",
  );
  sha = git("rev-parse", "HEAD");
  assert.deepEqual(
    (await plan()).map((job) => job.target),
    ["admin", "backend", "android"],
  );
  mkdirSync(join(cwd, "contract"));
  writeFileSync(join(cwd, "contract/routes.ts"), "export {};");
  git("add", "contract");
  sha = commit();
  const consumers = await plan();
  assert.deepEqual(
    consumers.map((job) => job.target),
    ["admin", "backend", "android"],
  );
  assert.deepEqual(
    (await plan(true)).map((job) => job.target),
    ["admin", "backend", "android", "ios"],
  );
  assert.ok(consumers.every((job) => !job.native));
});
