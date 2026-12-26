// Read-only public sample. Feed and detail may create normal pagination/view proofs.
const origin =
  process.env.BENCH_ORIGIN ||
  "https://yellow-trip-api-dev.seasplayoffical.workers.dev";
const repeats = Number(process.argv[2] || 5);
if (!Number.isInteger(repeats) || repeats < 1 || repeats > 30)
  throw Error("Use 1–30 samples");
const samples = new Map();
const paths = [
  "regions?locale=en",
  "home/config?regionId=sz",
  "feed?regionId=sz&mode=city",
  "search?regionId=sz&q=coffee",
  "posts/coffee-video",
  "posts/coffee/comments?sort=hot",
  "shops/coffee",
  "shops/coffee/reviews",
  "people/editorial?tab=posts",
  "people/editorial/connections?tab=following",
];
for (let i = 0; i < repeats; i++) {
  for (const path of paths) {
    const result = samples.get(path) ?? [];
    samples.set(path, result);
    const start = performance.now();
    try {
      const res = await fetch(origin + "/api/v1/" + path, {
        signal: AbortSignal.timeout(10000),
      });
      const body = await res.json();
      const timer = res.headers.get("server-timing") || "";
      if (!res.ok || !timer.includes("worker;dur="))
        throw Error("HTTP " + res.status + " or no timing header");
      const read = (key) =>
        Number(timer.match(new RegExp(key + ";dur=([0-9.]+)"))?.[1]);
      result.push({
        worker: read("worker"),
        db: read("db"),
        total: Math.round(performance.now() - start),
      });
      if (!i && path === "shops/coffee" && body.products?.length) {
        const item = encodeURIComponent(body.products[0].id);
        paths.push(
          "shops/coffee/products/" + item,
          "shops/coffee/items/" + item + "/comments",
        );
      }
    } catch (e) {
      console.error(path, e.message, e.cause?.code);
      result.push(null);
    }
  }
}
const summary = [];
for (const [path, rows] of samples) {
  const ok = rows.filter(Boolean);
  const p = (key, q) =>
    ok.map((x) => x[key]).sort((a, b) => a - b)[Math.ceil(ok.length * q) - 1];
  summary.push({
    path,
    success: ok.length,
    failed: rows.length - ok.length,
    p50: p("worker", 0.5),
    p95: p("worker", 0.95),
    max: p("worker", 1),
    db95: p("db", 0.95),
    networkIncluded95: p("total", 0.95),
    miss: ok.filter((x) => x.worker >= 250).length,
  });
}
console.table(summary);
if (summary.some((s) => s.failed || s.miss)) process.exitCode = 1;
