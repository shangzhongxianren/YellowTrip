import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

test("consultation desk and staff controls render according to access", async (t) => {
  const vite = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    appType: "custom",
    ssr: { external: ["@yellow-trip/contract"] },
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  t.after(() => vite.close());
  const { ChatDesk, Room } = await vite.ssrLoadModule("/src/ChatDesk.tsx");
  const { StaffPage } = await vite.ssrLoadModule("/src/Staff.tsx");
  const client = new QueryClient();
  const render = (component, props) =>
    renderToStaticMarkup(
      h(QueryClientProvider, { client }, h(component, props)),
    );
  const thread = {
    id: "sample",
    shopId: "coffee",
    customer: "顾客甲",
    shop: "橙光咖啡",
    updated: "2026-12-26T08:00:00Z",
    preview: "请问营业时间",
    unread: 3,
  };
  const desk = render(ChatDesk, { threads: [thread], error: false });
  for (const text of ["橙光咖啡", "顾客甲", "请问营业时间", ">3<"])
    assert.ok(desk.includes(text), text);
  assert.match(render(ChatDesk, { threads: [], error: false }), /暂无咨询/);
  assert.doesNotMatch(
    render(ChatDesk, { threads: [thread], error: true }),
    /顾客甲/,
  );
  client.setQueryData(["desk-room", thread.id], {
    threads: [thread],
    more: true,
    lines: [
      {
        id: "1",
        created: thread.updated,
        staff: false,
        product: {
          id: "brew",
          name: "手冲咖啡",
          priceMinor: 2900,
          currency: "CNY",
          summary: "单品",
        },
        text: "[商品] 手冲咖啡",
      },
      {
        id: "2",
        created: thread.updated,
        staff: true,
        text: "今天营业到晚上八点。",
        product: null,
      },
    ],
  });
  const room = render(Room, { thread });
  for (const text of [
    "加载更早消息",
    "手冲咖啡",
    "查看详情",
    "今天营业到晚上八点。",
    "发送",
  ])
    assert.ok(room.includes(text), text);
  client.setQueryData(
    ["staff"],
    [
      {
        name: "商家甲",
        email: "desk@example.org",
        enabled: true,
        role: "merchant",
        shopId: "coffee",
        claimed: true,
      },
    ],
  );
  const shops = [{ id: "coffee", name: "橙光咖啡" }];
  const owner = render(StaffPage, { shops, manage: true });
  for (const value of ["super_admin", "admin", "merchant", "support"])
    assert.ok(owner.includes('value="' + value + '"'), value);
  const admin = render(StaffPage, { shops, manage: false });
  assert.match(admin, /橙光咖啡/);
  assert.doesNotMatch(admin, /<form|<select/);
  client.clear();
});
