const fs = require("node:fs");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("../app/node_modules/playwright-core");
process.chdir(__dirname);
const manifest = require("./manifest.json");
const tokens = require("./tokens.json");
const png = "preview";
fs.mkdirSync(png, { recursive: true });
const read = (p) => fs.readFileSync(p, "utf8");
const board = (theme) => `<section id="${theme}">
<h2>${theme === "light" ? "浅色" : "深色"} <small>${theme === "light" ? "Light" : "Dark"}</small></h2>
<div class="grid">${manifest.screens
  .filter((f) => f.theme === theme)
  .map(
    ({ id, width, height, label, svg, layers }, i) => `<article>
<div><b>${String(i + 1).padStart(2, "0")}　${label.split(" ·")[0]}</b><small>${width} × ${height}</small></div>
<a class="frame" href="${svg}"><img width="${width}" height="${height}" src="${svg}" alt="${label}"></a>
<footer><a href="${svg}">SVG 图层</a><a href="${layers}">JSON 结构</a><a href="preview/${id}-${theme}.png">PNG 长图</a></footer>
</article>`,
  )
  .join("")}</div></section>`;
fs.writeFileSync(
  "index.html",
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yellow Trip · 设计稿</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#1a1c21;background:#edeff2;font:15px/1.5 'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif}
nav{display:flex;align-items:center;gap:24px;padding:14px 3vw;background:white;border-bottom:1px solid #ddd;flex-wrap:wrap}
strong{display:flex;align-items:center;gap:10px;margin-right:auto;font-size:19px;letter-spacing:-.6px}
a{color:inherit;text-decoration:none}a:hover{text-decoration:underline;text-decoration-color:#efb500;text-underline-offset:4px}
section{padding:28px 3vw 56px}h2{margin:0 0 22px;font-size:24px}small{font-size:13px;font-weight:500;opacity:.7;margin-left:8px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:2vw;max-width:1680px;margin:auto}
article>div,footer{display:flex;justify-content:space-between;align-items:center;padding:0 2px 12px}footer{font-size:12px;opacity:.8;padding-top:15px}
.frame img{width:100%;height:auto;display:block;border-radius:16px;box-shadow:0 6px 22px #1111}
#dark{background:#101114;color:#f9f9fb}#dark .frame img{outline:1px solid #ffffff12}
@media(max-width:1060px){.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:30px}nav{gap:12px}}
@media(max-width:620px){.grid{grid-template-columns:1fr}strong{width:100%}nav{font-size:13px}}
</style><nav><strong><img src="../assets/brand/yellow-trip.svg" width="32" alt=""><img src="../assets/brand/wordmark-light.svg" width="112" alt="Yellow Trip"></strong><a href="#light">浅色稿</a><a href="#dark">深色稿</a><a href="manifest.json">AI 交付清单</a><a href="tokens.json">设计参数</a><a href="../assets/icons/">图标库</a></nav>${board("light")}${board("dark")}</html>`,
);
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    const used = new Set();
    for (const f of manifest.screens) {
      const tree = JSON.parse(read(f.layers));
      const visit = (items) =>
        items.forEach((n) => {
          if (n.uri) assert(fs.existsSync(n.uri), n.uri);
          if (n.kind === "icon") used.add(n.name);
          if (n.kind === "text")
            assert(
              tokens.type[n.style] &&
                (tokens.base[n.color] || tokens.themes[f.theme][n.color]),
            );
          if (n.children) visit(n.children);
        });
      visit(tree.layers);
      await page.setViewportSize({ width: 390, height: f.height });
      await page.goto(pathToFileURL(f.svg).href);
      const check = await page.evaluate(async () => {
        await document.fonts.ready;
        const out = [];
        for (const el of document.querySelectorAll("text")) {
          const b = el.getBBox();
          if ((b.x < 0 || b.x + b.width > 390) && el.textContent !== "城市漫游")
            out.push([el.textContent, b.x + b.width]);
        }
        const ids = Array.from(document.querySelectorAll("[id]"), (x) => x.id);
        return {
          svg: document.documentElement.tagName,
          dupes: ids.length - new Set(ids).size,
          out,
          items: ids.length,
        };
      });
      console.log(f.label, check);
      assert.equal(check.svg, "svg");
      assert.equal(check.dupes, 0);
      await page.screenshot({
        path: png + "/" + f.id + "-" + f.theme + ".png",
      });
    }
    assert.deepEqual(
      fs
        .readdirSync("../assets/icons")
        .filter((file) => !used.has(file.replace(".svg", ""))),
      [],
    );
    await page.setViewportSize({ width: 1580, height: 900 });
    await page.goto(pathToFileURL("index.html").href);
    assert(
      await page.evaluate(() =>
        Array.from(document.images).every(
          (i) => i.complete && i.naturalWidth > 0,
        ),
      ),
    );
    for (const theme of ["light", "dark"])
      await page
        .locator("#" + theme)
        .screenshot({ path: "preview/board-" + theme + ".png", scale: "css" });
    await page.setViewportSize({ width: 840, height: 884 });
    await page.setContent(
      '<body style="margin:0;padding:20px;display:flex;gap:20px;background:#e9ebef">' +
        ["light", "dark"]
          .map(
            (theme) =>
              '<img width="390" height="844" style="border-radius:24px" src="screens/launch-' +
              theme +
              '.svg">',
          )
          .join("") +
        "</body>",
    );
    await page.screenshot({ path: "preview/launch-pair.png", scale: "css" });
    await page.setViewportSize({ width: 1660, height: 884 });
    for (const theme of ["light", "dark"]) {
      for (const [name, ids] of Object.entries({
        auth: ["welcome", "login", "country", "email"],
        sending: ["send-sms", "verify", "send-email", "verify-email"],
        dialogs: ["consent", "invalid", "exit", "register"],
        retry: ["failed", "resend", "expired", "checking"],
      })) {
        await page.setContent(
          '<body style="margin:0;padding:20px;display:flex;gap:20px;background:' +
            (theme === "light" ? "#e9ebef" : "#101114") +
            '">' +
            ids
              .map(
                (id) =>
                  `<img width="390" height="844" style="border-radius:24px" src="screens/${id}-${theme}.svg">`,
              )
              .join("") +
            "</body>",
        );
        await page.screenshot({
          path: "preview/" + name + "-" + theme + ".png",
          scale: "css",
        });
      }
    }
  } finally {
    await browser.close();
  }
})();
