// Run against the foreground dev build after exercising screens. Never print raw logs.
const { execFileSync } = require("node:child_process");
function adb(...args) {
  return execFileSync("adb", args, {
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
  });
}
const pid = adb("shell", "pidof", "-s", "com.yellowtrip.app").trim();
if (!/^\d+$/.test(pid)) throw Error("Open Yellow Trip first");
const logs = adb("logcat", "-d", "--pid=" + pid, "-s", "ReactNativeJS");
const pages = new Map();
for (const line of logs.split("\n")) {
  if (!line.includes("TripPerf")) continue;
  const json = line.match(/\{.*\}/)?.[0];
  if (!json) continue;
  const { page, phase, fps, slowPercent, worstMs } = JSON.parse(json);
  if (!["jsFrames", "uiFrames"].includes(phase) || !Number.isFinite(fps))
    continue;
  const key = page + "." + phase;
  const target = phase === "jsFrames" ? 50 : 55;
  const row = pages.get(key) ?? {
    key,
    target,
    n: 0,
    min: Infinity,
    sum: 0,
    miss: 0,
    slow: 0,
    worst: 0,
  };
  row.n++;
  row.sum += fps;
  row.min = Math.min(row.min, fps);
  row.miss += Number(fps <= target);
  row.slow = Math.max(row.slow, slowPercent);
  row.worst = Math.max(row.worst, worstMs);
  pages.set(key, row);
}
const summary = Array.from(
  pages.values(),
  ({ key, n, min, sum, miss, slow, worst }) => ({
    key,
    n,
    min,
    avg: Number((sum / n).toFixed(1)),
    miss,
    maxSlowPercent: slow,
    worstMs: worst,
  }),
);
console.table(summary);
const expected = process.argv.slice(2);
if (
  !summary.length ||
  summary.some((r) => r.miss) ||
  expected.some(
    (page) => !pages.has(page + ".jsFrames") || !pages.has(page + ".uiFrames"),
  )
)
  process.exitCode = 1;
