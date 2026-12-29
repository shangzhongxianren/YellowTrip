import * as S from "@yellow-trip/contract/schemas";
// In-memory fixtures only. No mail or SMS leaves the device.
const accounts = new Map([
  [
    "demo@example.com",
    { userId: "demo", nickname: "追风的旅人", avatar: null as number | null },
  ],
]);
const challenges = new Map<string, { address: string; created: number }>();
const tickets = new Map<string, { address: string; expires: number }>();
let seq = 0;
const session = (
  profile: Pick<S.AuthSession, "nickname" | "avatar" | "userId">,
) => ({
  ...profile,
  token: "mock-" + profile.userId,
  expiresAt: Date.now() + 30 * 86400000,
});
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
const fail = (message: string) =>
  json({ code: "AUTH_ERROR", requestId: "local", message }, 400);
const passwords = new Map<string, string>();
export async function mockAuth(
  path: string,
  body: unknown,
  authorization?: string | null,
) {
  await new Promise((resolve) => setTimeout(resolve, 650));
  const now = Date.now();
  const viewer = [...accounts].find(
    ([, a]) => authorization === "Bearer mock-" + a.userId,
  )?.[0];
  if (path === "logout") return json({ ok: true });
  if (path === "password-account") return json({ email: viewer ?? null });
  if (path === "password-login") {
    const { email, password } = S.PasswordLogin.parse(body);
    const address = email.toLowerCase();
    const account = accounts.get(address);
    return account && passwords.get(address) === password
      ? json(session(account))
      : fail("邮箱或密码错误，请重试");
  }
  if (path === "code") {
    const { address } = S.Destination.parse(body);
    if (address.startsWith("fail@") || address.endsWith("0000"))
      return fail("发送失败，请检查网络后重试");
    for (const [key, item] of challenges)
      if (item.address === address) {
        if (now - item.created < 60000) return fail("请稍后重新获取验证码");
        challenges.delete(key);
      }
    const challengeId = "code" + ++seq;
    challenges.set(challengeId, { address, created: now });
    return json({ challengeId, retryAfter: 60 });
  }
  if (path === "verify" || path === "password-confirm") {
    const { challengeId, code } = S.VerifyCode.parse(body);
    const challenge = challenges.get(challengeId);
    if (!challenge || now - challenge.created >= 300000)
      return fail("验证码已过期，请重新获取");
    if (code !== "123456") return fail("验证码有误，请重新输入");
    challenges.delete(challengeId);
    const { address } = challenge;
    const account = accounts.get(address);
    if (path === "password-confirm") {
      const { password, purpose } = S.PasswordConfirmation.parse(body);
      if (purpose === "change" && viewer !== address) return fail("账号不匹配");
      if (purpose === "signup" && account) return fail("该邮箱已注册");
      if (purpose !== "signup" && !account) return fail("该邮箱尚未注册");
      passwords.set(address, password);
    }
    if (account) return json(session(account));
    const ticket = "ticket" + ++seq;
    tickets.set(ticket, { address, expires: now + 600000 });
    return json({ ticket, registrationToken: "mock-registration" });
  }
  const { ticket, nickname, avatar } = S.Registration.parse(body);
  const item = tickets.get(ticket);
  if (!item || item.expires <= now) return fail("注册已超时，请返回重新验证");
  if (
    [...accounts.values()].some(
      (account) => account.nickname.toLowerCase() === nickname.toLowerCase(),
    )
  )
    return fail("该昵称已被使用，请换一个");
  tickets.delete(ticket);
  const profile = { nickname, avatar, userId: "user" + now };
  accounts.set(item.address, profile);
  return json(session(profile));
}
