const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
    });
    const assert = require("node:assert/strict");
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 240)));
    page.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(0, 180));
    });
    const url = pathToFileURL("design/Yellow-Trip.html").href;
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "share", {
        value: async (payload) => {
          window.lastShare = payload;
        },
      });
    });
    await page.goto(url + "#launch");
    const snap = async (name) => {
      await page.waitForTimeout(650);
      await page.screenshot({ path: "design/" + name + ".png" });
    };
    await snap("launch");
    await page.emulateMedia({ colorScheme: "dark" });
    await snap("launch-dark");
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto(url);
    await page.reload();
    await snap("home");
    const badge = page.getByText("3", { exact: true });
    assert.equal(await badge.count(), 0);
    page.setDefaultTimeout(4500);
    const label = (s) => page.getByLabel(s, { exact: true }).last();
    const click = (s) => page.getByText(s, { exact: true }).last().click();
    const pause = (n = 520) => page.waitForTimeout(n);
    await page.emulateMedia({ colorScheme: "dark" });
    await snap("home-dark");
    assert.deepEqual(errors, []);
    await click("地图");
    const pins = page.frameLocator('iframe[title="商家地图"]').locator(".pin");
    await pins.first().waitFor();
    await snap("map");
    await pins.first().click();
    await label("展开商家详情").waitFor();
    await snap("map-card");
    await label("展开商家详情").click();
    await page.getByText("店铺商品", { exact: true }).first().waitFor();
    await snap("map-shop");
    await label("返回").click();
    await pause();
    await label("关闭商家卡片").click();
    await label("搜索地图商家").fill("不存在的测试店铺");
    await page.getByText("没有符合条件的商家").waitFor();
    await label("清空搜索").click();
    await pins.first().waitFor();
    await click("首页");
    assert.deepEqual(errors, []);
    if (process.env.MAP_ONLY === "1") {
      console.log("Map preview passed");
      return;
    }
    await label("树下咖啡").click();
    await pause(135);
    await page.screenshot({ path: "dist/mid.png" });
    await snap("detail-dark");
    await page.emulateMedia({ colorScheme: "light" });
    await snap("detail");
    await label("分享文章").click();
    assert.equal(
      await page.evaluate(() => window.lastShare.url),
      "https://yellowtrip.example/posts/0",
    );
    await label("写评论").click();
    await click("邮箱登录");
    await label("邮箱地址").fill("demo@example.com");
    await click("获取验证码");
    await click("同意并继续");
    await label("六位验证码").fill("123456");
    await click("取消");
    await label("评论内容").waitFor({ state: "hidden" });
    await label("点赞").click();
    await label("收藏").click();
    await click("关注");
    await page.mouse.move(180, 560);
    await page.mouse.wheel(0, 920);
    await pause();
    await snap("comments");
    await page.getByText("展开更多回复", { exact: true }).first().click();
    await page.getByText("作者", { exact: true }).waitFor();
    await page.getByText("回复", { exact: true }).nth(1).click();
    await label("评论内容").fill("周六见");
    await snap("composer");
    await click("发送");
    await page.getByText(/回复 小满在路上：周六见/).waitFor();
    await label("点赞评论0_1").click();
    await label("点赞评论0_1").getByText("13", { exact: true }).waitFor();
    await label("写评论").click();
    await label("评论内容").fill("喜欢这家店");
    await click("发送");
    await page.getByText("评论 13", { exact: true }).waitFor();
    await page.getByText("喜欢这家店", { exact: true }).waitFor();
    await label("返回").click();
    await pause();
    await page.getByText("327", { exact: true }).waitFor();
    await click("附近");
    await snap("nearby");
    await click("关注");
    await snap("following");
    await click("消息");
    await click("全部已读");
    await page.getByText("没有未读消息").waitFor();
    assert.equal(await badge.count(), 0);
    await click("我的");
    await label("树下咖啡").waitFor();
    await click("深色");
    await click("跟随系统");
    await click("首页");
    await click("深圳");
    await click("深圳");
    await click("广州");
    await label("一隅咖啡").waitFor();
    await label("搜索内容").fill("老城");
    await click("搜索");
    await page.getByText(/相关结果/).waitFor();
    await click("清除");
    await click("广州");
    await click("深圳");
    await page.setViewportSize({ width: 1280, height: 860 });
    await page.reload();
    await click("运营配置预览");
    await label("树下咖啡排序").selectOption("auto");
    await label("海风单车驿站排序").selectOption("pin");
    await pause();
    const pos = async (name) => (await label(name).boundingBox()).x;
    assert((await pos("海风单车驿站")) < (await pos("悦来茶楼")));
    await label("悦来茶楼排序").selectOption("auto");
    await label("绿谷森林公园排序").selectOption("weight");
    await pause();
    assert(
      (await label("绿谷森林公园").boundingBox()).y <
        (await label("树下咖啡").boundingBox()).y,
    );
    await page.getByPlaceholder("频道名称").fill("旅行精选");
    await page.getByRole("checkbox").nth(2).check();
    await click("添加");
    await snap("admin");
    await click("收起");
    await page.getByTestId("channels").getByText("旅行精选").click();
    await label("海风单车驿站").waitFor();
    assert.equal(await label("树下咖啡").count(), 0);
    await page.setViewportSize({ width: 360, height: 780 });
    await page.reload();
    await click("咖啡茶饮");
    await pause();
    await label("树下咖啡").waitFor();
    assert.equal(await label("悦来茶楼").count(), 0);
    await click("咖啡茶饮");
    await pause();
    await page.mouse.move(160, 490);
    await page.mouse.wheel(0, 380);
    await pause();
    const before = (await label("海风单车驿站").boundingBox()).y;
    await label("海风单车驿站").click();
    await pause();
    await label("返回").click();
    await pause();
    assert(
      Math.abs((await label("海风单车驿站").boundingBox()).y - before) < 1,
    );
    await page.mouse.move(150, 420);
    await page.mouse.wheel(0, 2200);
    await pause();
    await page.getByText("暂无更多", { exact: true }).waitFor();
    await label("绿谷森林公园").click();
    await page.getByText(/还没有评论/).waitFor();
    await pause();
    await label("返回").click();
    await pause();
    for (const width of [320, 430]) {
      await page.setViewportSize({ width, height: 760 });
      await click("首页");
      await pause();
      await label("树下咖啡").click();
      await pause();
      for (const name of ["写评论", "点赞", "收藏", "查看评论", "分享文章"]) {
        const box = await label(name).boundingBox();
        assert(
          box.x >= 0 &&
            box.x + box.width <= width + 1 &&
            box.y + box.height <= 761,
          name,
        );
      }
      await label("返回").click();
      await pause();
    }
    assert.deepEqual(errors, []);
    await page.setViewportSize({ width: 1660, height: 884 });
    const screens = ["home", "detail", "home-dark", "detail-dark"];
    await page.setContent(
      '<body style="margin:0;padding:20px;background:#e3e5e8;display:flex;gap:20px">' +
        screens
          .map(
            (name) =>
              '<img width="390" height="844" style="border-radius:22px" src="' +
              name +
              '.png">',
          )
          .join("") +
        "</body>",
    );
    await page.screenshot({ path: "design/overview.png" });
    console.log("OK");
  } finally {
    await browser.close();
  }
})();
