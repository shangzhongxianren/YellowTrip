const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const url = require("node:url").pathToFileURL("design/Yellow-Trip.html").href;
(async () => {
  const browser = await chromium.launch({ channel: "msedge", headless: true });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  const label = (s) => page.getByLabel(s, { exact: true }).last();
  const text = (s) => page.getByText(s, { exact: true }).last();
  const click = (s) => text(s).click();
  const passwords = async (value) => {
    await label("新密码").fill(value);
    await label("确认密码").fill(value);
  };
  try {
    await page.goto(url);
    await click("我的");
    await click("邮箱登录 / 注册");
    await label("邮箱地址").fill("new@example.org");
    await label("密码").fill("incorrect");
    await label("同意协议").click();
    await click("登录");
    await text("邮箱或密码错误，请重试").waitFor();
    await click("注册账号");
    await passwords("test-email-1");
    await label("确认密码").fill("mismatch");
    await click("注册并发送验证码");
    await text("两次输入的密码不一致").waitFor();
    await label("确认密码").fill("test-email-1");
    await click("注册并发送验证码");
    await label("六位验证码").fill("000000");
    await text("验证码有误，请重新输入").waitFor();
    await label("六位验证码").fill("123456");
    await label("昵称").fill("小雨");
    await click("完成注册");
    await label("设置").click();
    await click("账号与安全");
    await label("修改密码").click();
    await passwords("test-email-2");
    await click("发送邮箱验证码");
    await label("六位验证码").fill("123456");
    await text("退出当前账号").waitFor();
    await page.reload();
    await click("我的");
    await click("邮箱登录 / 注册");
    await click("忘记密码");
    await label("邮箱地址").fill("demo@example.com");
    await passwords("reset-example");
    await click("发送邮箱验证码");
    await click("同意并继续");
    await label("六位验证码").fill("123456");
    await text("追风的旅人").waitFor();
    assert.deepEqual(errors, []);
    console.log("Email registration, password change and reset passed");
  } catch (e) {
    console.error(errors);
    await page.screenshot({ path: "dist/email-test.png" });
    throw e;
  } finally {
    await browser.close();
  }
})();
