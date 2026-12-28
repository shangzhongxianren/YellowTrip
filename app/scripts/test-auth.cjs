const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const url = require("node:url").pathToFileURL("design/Yellow-Trip.html").href;
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  p.setDefaultTimeout(5000);
  p.on("pageerror", (e) => errors.push(e.message));
  const label = (s) => p.getByLabel(s, { exact: true }).last(),
    text = (s) => p.getByText(s, { exact: true }).last(),
    click = (s) => text(s).click();
  const auth = p.getByTestId("auth");
  const wait = (ms) => p.waitForTimeout(ms);
  const snap = async (name) => {
    await wait(280);
    await p.screenshot({ path: "design/auth-" + name + ".png" });
  };
  const visible = async (field, h) => {
    const box = await label(field).boundingBox();
    assert(
      box && box.y >= 0 && box.y + box.height <= h + 1,
      field + " " + JSON.stringify(box),
    );
  };
  const resize = async (width, height) => {
    await p.setViewportSize({ width, height });
    await wait(350);
  };
  const next = async (n) => {
    await p.evaluate((n) => {
      const old = Date.now;
      Date.now = () => old() + n;
    }, n);
    await wait(600);
  };
  const error = async (field, msg) => {
    await label(field).fill("bad");
    await label(field).blur();
    await text(msg).waitFor();
    await label(field).focus();
    await text(msg).waitFor({ state: "hidden" });
  };
  try {
    await p.goto(url);
    await click("我的");
    await auth.waitFor({ state: "visible" });
    await label("关闭登录").click();
    await auth.waitFor({ state: "hidden" });
    assert.equal(await label("设置").count(), 0);
    const coffee = p.getByLabel("喜欢树下咖啡", { exact: true }).first();
    await coffee.click();
    await snap("welcome");
    await label("关闭登录").click();
    await auth.waitFor({ state: "hidden" });
    await text("326").waitFor();
    await coffee.click();
    await click("手机号登录");
    await label("选择国家或地区 中国 +86").click();
    await label("搜索区号").fill("+66");
    await click("泰国");
    await error("手机号", "请输入正确的手机号");
    await label("手机号").fill("812345678");
    await resize(320, 320);
    await visible("获取验证码", 320);
    await visible("手机号", 320);
    await click("获取验证码");
    await click("暂不同意");
    assert.equal(await label("六位验证码").count(), 0);
    await resize(390, 844);
    await snap("phone");
    await click("获取验证码");
    await click("同意并继续");
    await text("短信发送中…").waitFor();
    const ring = p.getByTestId("spinner");
    const rotation = () =>
      ring.evaluate((node) => getComputedStyle(node).transform);
    const initialAngle = await rotation();
    await wait(140);
    assert.notEqual(await rotation(), initialAngle);
    assert.equal(
      await label("短信发送中…").getAttribute("aria-disabled"),
      "true",
    );
    await p.screenshot({ path: "design/auth-sending.png" });
    await p.getByTestId("spinner").waitFor();
    await label("六位验证码").waitFor();
    await snap("verify");
    await label("六位验证码").fill("12");
    await label("六位验证码").blur();
    await text("请输入六位验证码").waitFor();
    await label("六位验证码").focus();
    await text("请输入六位验证码").waitFor({ state: "hidden" });
    await p.getByText(/重新获取 \(59\)/).waitFor();
    await label("返回上一步").click();
    await click("继续登录");
    await label("返回上一步").click();
    await click("确认返回");
    await click("获取验证码");
    await label("六位验证码").waitFor();
    await next(61000);
    await click("重新获取");
    await p.getByTestId("spinner").waitFor();
    await p.getByText(/重新获取 \(60\)/).waitFor();
    await label("六位验证码").fill("000000");
    await text("验证码有误，请重新输入").waitFor();
    await label("六位验证码").fill("123456");
    await text("正在验证…").waitFor();
    await label("昵称").waitFor();
    await snap("register");
    await click("完成注册");
    await text("请输入昵称").waitFor();
    await label("昵称").fill("小满");
    await resize(320, 300);
    await visible("完成注册", 300);
    await visible("昵称", 300);
    await click("完成注册");
    await text("注册中…").waitFor();
    await auth.waitFor({ state: "hidden" });
    await resize(390, 844);
    await text("327").waitFor();
    await p.reload();
    await click("我的");
    await text("小满").waitFor();
    await label("设置").click();
    await click("退出登录");
    await click("首页");
    await p.getByLabel("树下咖啡", { exact: true }).first().click();
    await wait(500);
    await label("收藏").click();
    await click("邮箱登录");
    await error("邮箱地址", "请输入正确的邮箱地址");
    await label("邮箱地址").fill("fail@example.com");
    await label("同意协议").click();
    await click("获取验证码");
    await text("邮件发送中…").waitFor();
    await text("发送失败，请检查网络后重试").waitFor();
    await p.emulateMedia({ colorScheme: "dark" });
    await snap("failure");
    await label("邮箱地址").fill("demo@example.com");
    await click("获取验证码");
    await label("六位验证码").waitFor();
    await next(301000);
    await label("六位验证码").fill("123456");
    await text("验证码已过期，请重新获取").waitFor();
    await click("重新获取");
    await p.getByText(/重新获取 \(60\)/).waitFor();
    await label("六位验证码").fill("123456");
    await auth.waitFor({ state: "hidden" });
    await wait(500);
    await label("返回").click();
    await wait(500);
    await click("我的");
    await text("追风的旅人").waitFor();
    await label("树下咖啡").waitFor();
    assert.deepEqual(errors, []);
    console.log("Auth checks passed");
  } catch (e) {
    await p.screenshot({ path: "dist/auth-error.png" });
    console.log(errors);
    throw e;
  } finally {
    await browser.close();
  }
})();
