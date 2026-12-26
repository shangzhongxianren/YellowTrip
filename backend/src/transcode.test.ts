import { test } from "node:test";
import assert from "node:assert/strict";
import { trusted, transcode } from "./transcode.ts";
test("only dev deploy workflow can publish renditions", async () => {
  const claims = {
    repository: "shangzhongxianren/YellowTrip",
    ref: "refs/heads/dev",
    workflow_ref:
      "shangzhongxianren/YellowTrip/.github/workflows/dev.yml@refs/heads/dev",
    exp: Date.now() / 1000 + 60,
    event_name: "push",
  };
  assert.ok(trusted(claims));
  for (const field of Object.keys(claims))
    assert.equal(trusted({ ...claims, [field]: "invalid" }), false);
  for (const [path, method] of [
    ["sources", "GET"],
    ["variant", "PUT"],
  ]) {
    const r = await transcode.request(
      "/internal/dev/video/" + path,
      { method },
      { MEDIA_CDN: "https://media-dev.mewpupu.com" },
    );
    assert.equal(r.status, 403);
  }
});
