const { wordmark } = require("./launch.cjs");

module.exports = function auth(id, ui) {
  const { theme, colors, status, bottom, group, rect, icon, txt, add, brand } =
    ui;
  const email = id.includes("email");
  const center = (s, y, style = "label", color = "ink") =>
    txt(s, 195, y, style, color, "middle");
  const glyph = (name, x, y, body) =>
    add(
      { kind: "symbol", name, x, y, svg: body },
      '<g transform="translate(' + x + " " + y + ')">' + body + "</g>",
    );
  const action = (text, y, next) =>
    group("submit", "PrimaryButton", { next }, () => {
      rect(28, y, 334, 54, 27, "yellow");
      center(text, y + 27, "action", "black");
    });
  const field = (title, y, value) =>
    group("field", "AuthField", { title }, () => {
      txt(title, 28, y - 23, "card");
      rect(28, y, 334, 56, 15, "soft");
      txt(value, 46, y + 28, "body", "ink");
    });

  const welcome = id === "welcome";
  const sending = id.startsWith("send-");
  const otp = [
    "verify",
    "verify-email",
    "exit",
    "invalid",
    "resend",
    "expired",
    "checking",
  ].includes(id);
  const line = (name, x, y, d, color = "ink") =>
    glyph(
      name,
      x,
      y,
      '<path d="' +
        d +
        '" fill="none" stroke="' +
        colors[color] +
        '" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"/>',
    );
  const termsY = 756;
  const consent = (checked, y = termsY) =>
    group(
      "terms",
      "TermsConsent",
      {
        checked,
        anchor: "bottomSafeArea",
        align: "center",
        links: ["terms", "privacy"],
      },
      () => {
        rect(
          52,
          y - 8,
          16,
          16,
          8,
          checked ? "yellow" : "surface",
          checked ? "yellow" : "muted",
        );
        if (checked) line("check", 55, y - 5, "M0 5l4 4 6-8", "black");
        txt("我已阅读并同意", 76, y, "meta", "sub");
        txt("《用户协议》", 167, y, "meta", "gold");
        txt("和", 246, y, "meta", "sub");
        txt("《隐私政策》", 260, y, "meta", "gold");
        center("首次验证后需完善资料以完成注册", y + 22, "meta", "sub");
      },
    );
  status();
  group(
    "nav",
    "AuthNavigation",
    { back: welcome ? "dismiss" : otp ? "exit" : "previous" },
    () => {
      rect(18, 50, 40, 40, 20, "surface", "line");
      if (welcome) line("close", 31, 63, "M0 0l14 14M14 0L0 14");
      else icon("back", 28, 60, 20);
    },
  );
  if (welcome) {
    group("identity", "BrandLockup", {}, () => {
      add(
        {
          kind: "vector",
          uri: "../assets/brand/yellow-trip.svg",
          x: 61,
          y: 183,
          w: 54,
          h: 54,
        },
        '<g transform="translate(61 183) scale(.54)">' + brand + "</g>",
      );
      add(
        {
          kind: "vector",
          uri: "../assets/brand/wordmark-" + theme + ".svg",
          x: 128,
          y: 191,
          w: 202.4,
          h: 38.72,
        },
        '<g transform="translate(128 191) scale(.88)">' +
          wordmark(colors.ink) +
          "</g>",
      );
      center("像 当 地 人 一 样 旅 行", 268, "tab", "sub");
    });
    action("手机号登录", 399, "login");
    line(
      "phone",
      125,
      416,
      "M2 0h10q2 0 2 2v16q0 2-2 2H2q-2 0-2-2V2Q0 0 2 0ZM6 17h2",
      "black",
    );
    group("mail", "SecondaryButton", { next: "email" }, () => {
      rect(28, 469, 334, 54, 27, "surface", "line", 1.5);
      line("mail", 129, 489, "M0 0h19v14H0ZM0 1l9.5 7L19 1");
      center("邮箱登录", 496, "action");
    });
    group(
      "providers",
      "ProviderSlots",
      { reserved: true, apple: "ios" },
      () => {
        rect(73, 587, 56, 1, 0, "line");
        rect(261, 587, 56, 1, 0, "line");
        center("其他登录方式", 587, "meta", "muted");
        for (const [i, name] of ["Google", "Apple"].entries()) {
          const x = 149 + i * 92,
            y = 641;
          rect(x - 24, y - 24, 48, 48, 24, "surface", "line");
          if (i === 0)
            glyph(
              "Google",
              x - 11,
              y - 11,
              '<path fill="#4285F4" d="M21.6 11.2q0-1-.2-2H11v4.1h6a5.2 5.2 0 0 1-2.2 3.4l3.5 2.7q3.3-3 3.3-8.2"/><path fill="#34A853" d="M11 22q4.5 0 7.3-2.6l-3.5-2.7A6.6 6.6 0 0 1 4.7 13L1 15.9A11 11 0 0 0 11 22"/><path fill="#FBBC05" d="M4.7 13a7 7 0 0 1 0-4L1 6.1a11 11 0 0 0 0 9.8Z"/><path fill="#EA4335" d="M4.7 9a6.7 6.7 0 0 1 10.8-3l3.2-3.2A11 11 0 0 0 1 6.1Z"/>',
            );
          else
            glyph(
              "Apple",
              x - 11,
              y - 12,
              '<path fill="' +
                colors.ink +
                '" d="M11 6q0-5 5-6 0 5-5 6M19.5 8.1c-3-4-6-1.3-9-1.3S5 4 2 8c-4 5 1 15 4.4 15 1.8 0 2.3-1 4.3-1s2.5 1 4.3 1q3 0 5.3-6-6.5-4-0.8-8.9"/>',
            );

          txt(name, x, 686, "meta", "sub", "middle");
        }
      },
    );
    consent(false);
  } else if (id === "country") {
    center("选择国家或地区", 70, "action");
    group("search", "RegionSearch", { by: ["country", "dialCode"] }, () => {
      rect(20, 111, 350, 44, 22, "soft");
      line(
        "search",
        37,
        124,
        "M14 7a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5 5",
        "sub",
      );
      txt("搜索国家、地区或区号", 66, 133, "label", "muted");
    });
    group("regions", "RegionList", { selection: "TH", sample: true }, () => {
      txt("常用", 24, 188, "meta", "sub");
      const rows = [
        ["中国大陆", "86"],
        ["中国香港", "852"],
        ["新加坡", "65"],
        ["泰国", "66"],
        ["马来西亚", "60"],
        ["越南", "84"],
        ["澳大利亚", "61"],
        ["奥地利", "43"],
        ["巴西", "55"],
        ["比利时", "32"],
      ];
      rows.forEach(([name, code], i) => {
        const y = 230 + i * 50 + (i >= 6 ? 38 : 0) + (i >= 8 ? 30 : 0);
        if (i === 6) txt("A", 24, y - 44, "card", "sub");
        if (i === 8) txt("B", 24, y - 39, "card", "sub");
        if (i === 3) {
          rect(16, y - 23, 338, 46, 12, "soft");
          rect(24, y - 10, 4, 20, 2, "yellow");
          line("check", 279, y - 5, "M0 5l5 5 10-11");
        }
        txt(name, 36, y, "tab");
        txt("+" + code, 338, y, "tab", "sub", "end");
      });
      [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].forEach((c, i) =>
        txt(c, 373, 218 + i * 20, "micro", "sub", "middle"),
      );
    });
  } else if (otp) {
    const error = id === "invalid" || id === "expired";
    const busy = id === "resend" || id === "checking";
    txt("请输入验证码", 28, 139, "title");
    group(
      "code",
      "CodeInput",
      { autoSubmit: true, length: 6, channel: email ? "email" : "sms" },
      () => {
        txt(
          email ? "已发送至 li***@example.com" : "已发送至 +66 81 *** 4567",
          28,
          190,
          "label",
          "sub",
        );
        rect(259, 173, 103, 34, 17, error ? "yellow" : "soft");
        txt(
          id === "resend" ? "发送中…" : error ? "重新获取" : "重新获取 (56)",
          310,
          190,
          "meta",
          error ? "black" : "sub",
          "middle",
        );
        const digits =
          id === "resend" ? "" : error || id === "checking" ? "268391" : "268";
        for (let i = 0; i < 6; i++) {
          const x = 28 + i * 57;
          rect(
            x,
            291,
            49,
            i === digits.length ? 2 : 1,
            0,
            error ? "danger" : i === digits.length ? "yellow" : "line",
          );
          if (digits[i]) txt(digits[i], x + 24, 261, "title", "ink", "middle");
          else if (i === digits.length) rect(x + 24, 248, 2, 25, 1, "ink");
        }
        if (busy)
          txt(
            id === "checking" ? "正在验证…" : "正在重新发送短信…",
            28,
            322,
            "label",
            "sub",
          );
        else if (error)
          txt(
            id === "expired"
              ? "验证码已过期，请重新获取"
              : "验证码有误，请重新输入",
            28,
            322,
            "label",
            "danger",
          );
        else
          txt(
            email
              ? "没收到邮件？请检查垃圾邮件文件夹"
              : "没收到短信？请核对区号和手机号",
            28,
            322,
            "meta",
            "sub",
          );
      },
    );
    group("keyboard", "NumericKeyboard", { systemManaged: true }, () => {
      rect(0, 552, 390, 292, 0, "canvas");
      for (let i = 0; i < 12; i++) {
        const x = 6 + (i % 3) * 128,
          y = 568 + Math.floor(i / 3) * 59;
        if (i === 9) continue;
        if (i === 11) {
          line(
            "delete",
            x + 48,
            y + 15,
            "M0 10 8 0H27V20H8ZM13 6l8 8M21 6l-8 8",
          );
          continue;
        }
        rect(x, y, 122, 51, 7, "surface");
        txt(String((i + 1) % 11), x + 61, y + 25, "headline", "ink", "middle");
      }
    });
  } else if (id !== "register") {
    txt(email ? "邮箱登录 / 注册" : "手机号登录 / 注册", 28, 139, "title");
    group(
      "account",
      "IdentityForm",
      {
        channel: email ? "email" : "sms",
        region: email ? null : "TH",
        state: sending ? "sending" : id === "failed" ? "failed" : "ready",
      },
      () => {
        if (!email) {
          group(
            "region",
            "DialCodePicker",
            { region: "TH", accessibilityLabel: "泰国 +66", next: "country" },
            () => {
              glyph(
                "flag-TH",
                28,
                220,
                '<rect width="27" height="18" rx="3" fill="#A51931"/><path fill="#F4F5F8" d="M0 3h27v12H0z"/><path fill="#2D2A4A" d="M0 6h27v6H0z"/>',
              );
              txt("+66", 63, 229, "tab");
              icon("down", 102, 221, 16, "sub");
            },
          );
          rect(132, 219, 1, 20, 0, "line");
        }
        txt(
          email ? "lin@example.com" : "81 234 4567",
          email ? 28 : 149,
          229,
          "body",
        );
        rect(341, 220, 18, 18, 9, "soft");
        line("clear", 346, 225, "M0 0l8 8M8 0L0 8", "sub");
        rect(28, 255, 334, 1, 0, "line");
        if (id === "failed")
          txt("短信发送失败，请检查网络后重试", 28, 278, "meta", "danger");
      },
    );
    const submitY = 310;
    if (sending) {
      group("submit", "PrimaryButton", { busy: true, disabled: true }, () => {
        rect(28, submitY, 334, 54, 27, "yellow");
        line("spinner", 125, submitY + 18, "M17 9a8 8 0 1 1-8-8", "black");
        center(
          email ? "邮件发送中…" : "短信发送中…",
          submitY + 27,
          "action",
          "black",
        );
      });
    } else if (id === "failed") {
      action("重新发送", submitY, "verify");
    } else action("获取验证码", submitY, email ? "verify-email" : "verify");
    center(
      email ? "使用手机号登录" : "使用邮箱登录",
      submitY + 98,
      "label",
      "gold",
    );
    consent(sending || id === "failed");
    if (id === "consent") dialog(true);
  }
  if (id === "exit") dialog(false);
  function dialog(privacy) {
    group(
      "dialog",
      "ConfirmDialog",
      { type: privacy ? "consent" : "exit" },
      () => {
        rect(0, 0, 390, 844, 0, "overlay");
        rect(30, 315, 330, 184, 24, "surface");
        center(
          privacy ? "请先阅读并同意协议" : "要中断登录吗？",
          356,
          "headline",
        );
        if (privacy)
          center("《用户协议》 和 《隐私政策》", 395, "label", "gold");
        else center("返回后将清空已输入的验证码", 395, "label", "sub");
        rect(50, 431, 139, 46, 23, "surface", "line");
        rect(201, 431, 139, 46, 23, "yellow");
        txt(
          privacy ? "暂不同意" : "确认返回",
          119,
          454,
          "card",
          "ink",
          "middle",
        );
        txt(
          privacy ? "同意并继续" : "继续验证",
          270,
          454,
          "card",
          "black",
          "middle",
        );
      },
    );
  }
  if (id === "register") {
    txt("创建你的账号", 28, 149, "title");
    txt("选个昵称，让旅友认出你", 28, 198, "label", "sub");
    group("avatar", "AvatarPicker", { optional: true }, () => {
      rect(147, 236, 96, 96, 48, "yellow");
      icon("plane", 169, 258, 52, "black", "white");
      rect(212, 301, 34, 34, 17, "ink", "surface", 3);
      glyph(
        "camera",
        220,
        311,
        '<path fill="' +
          colors.surface +
          '" fill-rule="evenodd" d="M0 3H5L7 0H12L14 3H18V14H0ZM5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0"/>',
      );
      center("更换头像", 357, "meta", "sub");
    });
    field("昵称", 420, "追风的旅人");
    action("完成注册", 508, "return");
  }
  bottom(844);
};
