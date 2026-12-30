import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("Mine banner previews independently of the splash ad", async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    appType: "custom",
    ssr: { external: ["@yellow-trip/contract"] },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  t.after(() => vite.close());

  const { LaunchAdPage } = await vite.ssrLoadModule("/src/LaunchAdPage.tsx");
  const client = new QueryClient();
  const render = () =>
    renderToStaticMarkup(
      h(
        QueryClientProvider,
        { client },
        h(LaunchAdPage, {
          shops: [{ id: "coffee", name: "橙光咖啡", active: true }],
        }),
      ),
    );
  const key = ["/api/v1/admin/mine-ad"];
  client.setQueryData(key, { ad: null });
  assert.match(render(), /上传横图后预览/);
  client.setQueryData(key, {
    ad: {
      enabled: true,
      shopId: "coffee",
      mediaUrl: "https://example.org/banner.jpg",
    },
  });
  client.setQueryData(["/api/v1/admin/home-banner"], {
    ad: {
      enabled: true,
      shopId: "coffee",
      mediaUrl: "https://example.org/home.jpg",
    },
  });
  const html = render();
  assert.match(html, /首页横幅/);
  assert.match(html, /添加轮播图/);
  assert.match(html, /移除当前图/);
  assert.match(html, /home\.jpg/);
  assert.match(html, /裁剪为 1200 × 360/);
  assert.match(html, /已启用/);
  assert.match(html, /src="https:\/\/example.org\/banner.jpg"/);
  assert.match(html, /橙光咖啡/);
  assert.doesNotMatch(html, /video\/mp4/);
});
