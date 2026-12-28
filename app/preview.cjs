const fs = require("node:fs");
const read = (p) => fs.readFileSync("dist" + p, "utf8");
let html = read("/index.html");
const js = read(html.match(/src="(.*?\.js)"/)[1]).replace(
  /"\/assets\/([^"]+\.(png|jpg))"/g,
  (_, name, type) => {
    const data = fs.readFileSync("dist/assets/" + name).toString("base64");
    return `URL.createObjectURL(new Blob([Uint8Array.from(atob("${data}"),v=>v.charCodeAt(0))],{type:"image/${type === "jpg" ? "jpeg" : type}"}))`;
  },
);
html = html
  .replace(/<link rel="preload"[^>]*>/g, "")
  .replace(
    /<link rel="stylesheet" href="([^"]+)">/,
    (_, file) => "<style>" + read(file) + "</style>",
  )
  .replace(
    /<script src=[^>]*><\/script>/,
    () =>
      "<script>" +
      js
        .replaceAll("<script>", "\\x3cscript>")
        .replaceAll("</script", "<\\/script") +
      "</script>",
  );
fs.mkdirSync("design", { recursive: true });
fs.writeFileSync("design/Yellow-Trip.html", html);
