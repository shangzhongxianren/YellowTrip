import { businessError } from "@yellow-trip/contract/schemas";
import React, { useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Keyboard,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Easing,
  useSharedValue,
  withTiming,
  FadeOut,
  SlideOutDown,
  useAnimatedStyle,
  useReducedMotion,
} from "react-native-reanimated";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Check, X } from "lucide-react-native";
import type { CountryCode } from "libphonenumber-js";
import { Button, Tap, Label, Icon, Avatar, yellow } from "../../components";
import { Daylight } from "../../components/Daylight";
import { useUI } from "../../hooks/useUI";
import { closeAuth, useAuthStore } from "../../auth/store";
import { googleLogin } from "../../auth/google";
import { api } from "../../api/client";
import { destination, requestCode, type CodeRequest } from "./helpers/account";
import { EmailForm } from "./components/EmailForm";
import { Form } from "./components/Form";
import { Verify } from "./components/Verify";
import { Welcome } from "./components/Welcome";
import { RegionButton, Regions } from "./components/Regions";
type Dialog = {
  title: string;
  body: string;
  cancel?: string;
  confirm: string;
  action?: () => void;
  decline?: () => void;
};
export default function Auth() {
  const { c, size, height } = useUI();
  const safe = useSafeAreaInsets();
  const { height: keyboard } = useReanimatedKeyboardAnimation();
  const inset = useAnimatedStyle(() => ({
    bottom: Math.max(0, -keyboard.value),
  }));
  const reduced = useReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withTiming(1, {
      duration: 245,
      easing: Easing.out(Easing.quad),
    });
  }, [progress]);
  const entrance = useAnimatedStyle(() => ({
    transform: [{ translateY: reduced ? 0 : (1 - progress.value) * height }],
  }));
  const compact = height < 550;
  const [step, go] = useState<
    "welcome" | "sms" | "email" | "regions" | "verify" | "register"
  >("welcome");
  const [method, setMethod] = useState<"sms" | "email">("sms");
  const [iso, select] = useState<CountryCode>("CN");
  const [accepted, accept] = useState(false);
  const [dialog, show] = useState<Dialog>();
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<CodeRequest>();
  const [ticket, setTicket] = useState("");
  const [proof, setProof] = useState("");
  const [googleRegistration, setGoogleRegistration] = useState(false);
  function finish(
    result: Awaited<ReturnType<typeof api.verify>>,
    google = false,
  ) {
    Keyboard.dismiss();
    if ("ticket" in result) {
      setGoogleRegistration(google);
      setTicket(result.ticket);
      setProof(result.registrationToken);
      useAuthStore.setState({ status: "registering" });
      go("register");
    } else closeAuth({ ...result, googleLogin: google });
  }
  const [avatar, setAvatar] = useState<number | null>(null);
  const fields = useRef({ sms: "", email: "" });
  const [webInset, setWebInset] = useState(0);
  useEffect(() => {
    Keyboard.dismiss();
    if (Platform.OS !== "web") return;
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () =>
      setWebInset(
        Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop),
      );
    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  const welcome = step === "welcome",
    sms = method === "sms";
  function start(channel: "sms" | "email") {
    Keyboard.dismiss();
    setMethod(channel);
    go(channel);
  }
  function back() {
    if (dialog) {
      dialog.decline?.();
      show(undefined);
      return;
    }
    if (busy) return;
    Keyboard.dismiss();
    if (welcome) closeAuth();
    else if (step === "regions") go("sms");
    else if (step === "verify" || step === "register") {
      show({
        title: "要中断登录吗？",
        body:
          step === "verify"
            ? "返回后将清空已输入的验证码"
            : "返回后需要重新验证账号",
        cancel: "继续登录",
        confirm: "确认返回",
        action: () => {
          setTicket("");
          setProof("");
          setChallenge(undefined);
          setAvatar(null);
          useAuthStore.setState({ status: "guest" });
          go(method);
        },
      });
    } else go("welcome");
  }
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => sub.remove();
  });
  const info = (title: string, body: string) =>
    show({ title, body, confirm: "知道了" });
  function consent(): Promise<boolean> {
    if (accepted) return Promise.resolve(true);
    return new Promise((resolve) => {
      show({
        title: "请先阅读并同意协议",
        body: "请阅读《用户协议》和《隐私政策》。",
        cancel: "暂不同意",
        confirm: "同意并继续",
        action: () => {
          accept(true);
          resolve(true);
        },
        decline: () => resolve(false),
      });
    });
  }
  const terms = (
    <View className="items-center" style={{ paddingBottom: 8 }}>
      <View className="flex-row items-center justify-center flex-wrap">
        <Tap
          accessibilityRole="checkbox"
          accessibilityState={{ checked: accepted }}
          accessibilityLabel="同意协议"
          disabled={busy}
          onPress={() => accept(!accepted)}
          className="flex-row items-center gap-2"
          style={{ minHeight: 44 }}
        >
          <View
            className="rounded-full items-center justify-center"
            style={{
              width: 17,
              height: 17,
              backgroundColor: accepted ? yellow : c.card,
              borderColor: accepted ? yellow : c.sub,
              borderWidth: 1,
            }}
          >
            {accepted && <Check size={12} color="#121316" />}
          </View>
          <Label size={13} muted>
            我已阅读并同意
          </Label>
        </Tap>
        <Tap
          disabled={busy}
          onPress={() =>
            info(
              "用户协议",
              "请使用本人邮箱或 Google 账号登录。请勿分享验证码。",
            )
          }
          className="justify-center"
          style={{ minHeight: 44 }}
        >
          <Label size={13} color={c.gold}>
            《用户协议》
          </Label>
        </Tap>
        <Label muted size={13}>
          和
        </Label>
        <Tap
          disabled={busy}
          onPress={() =>
            info(
              "隐私政策",
              "登录信息用于验证身份。定位只在获得授权后用于附近内容与距离计算。",
            )
          }
          className="justify-center"
          style={{ minHeight: 44 }}
        >
          <Label size={13} color={c.gold}>
            《隐私政策》
          </Label>
        </Tap>
      </View>
      <Label muted size={13} style={{ textAlign: "center" }}>
        首次验证后需完善资料以完成注册
      </Label>
    </View>
  );
  async function send(text: string) {
    const account = destination(text, sms ? iso : undefined);
    if (!account) return;
    const code = await requestCode(account);
    setChallenge(code);
    go("verify");
  }

  return (
    <Animated.View
      exiting={reduced ? FadeOut.duration(100) : SlideOutDown.duration(170)}
      style={StyleSheet.absoluteFill}
    >
      <Animated.View
        testID="auth"
        accessibilityViewIsModal

        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: c.card,
            paddingTop: safe.top,
            paddingHorizontal: size(26),
            paddingBottom: Math.max(10, safe.bottom),
          },
          entrance,
          Platform.OS === "web"
            ? { bottom: webInset }
            : step === "regions"
              ? inset
              : undefined,
        ]}
      >
        <Daylight sprig={welcome} />
        <View style={{ height: compact ? 46 : 56, justifyContent: "center" }}>
          <Tap
            disabled={busy}
            accessibilityLabel={welcome ? "关闭登录" : "返回上一步"}
            onPress={back}
            className="items-center justify-center rounded-full"
            style={{
              width: 44,
              height: 44,
              borderColor: c.line,
              borderWidth: 1,
              marginLeft: -6,
              backgroundColor: c.card,
            }}
          >
            {welcome ? (
              <X size={22} color={c.ink} />
            ) : (
              <Icon name="back" size={20} />
            )}
          </Tap>
        </View>
        {welcome && (
          <Welcome
            start={start}
            terms={terms}
            provider={async (name) => {
              if (name !== "Google" || busy || !(await consent())) return;
              setBusy(true);
              try {
                const result = await googleLogin();
                if (result) finish(result, true);
              } catch (e) {
                info(
                  "Google 登录",
                  e instanceof Error
                    ? e.message
                    : businessError("AUTH_UNAVAILABLE"),
                );
              } finally {
                setBusy(false);
              }
            }}
          />
        )}
        {step === "regions" && (
          <Regions
            iso={iso}
            select={(value) => {
              Keyboard.dismiss();
              select(value);
              go("sms");
            }}
          />
        )}
        {step === "email" && (
          <EmailForm
            done={finish}
            setBusy={setBusy}
            terms={terms}
            consent={consent}
          />
        )}
        {step === "sms" && (
          <Form
            key={method + iso}
            title={sms ? "手机号登录 / 注册" : "邮箱登录 / 注册"}
            compact={compact}
            initial={fields.current[method]}
            setBusy={setBusy}
            input={{
              accessibilityLabel: sms ? "手机号" : "邮箱地址",
              placeholder: sms ? "请输入手机号" : "请输入邮箱地址",
              keyboardType: sms ? "phone-pad" : "email-address",
              autoComplete: sms ? "tel" : "email",
              maxLength: sms ? 22 : 254,
            }}
            change={(v) => {
              fields.current[method] = v;
            }}
            prefix={
              sms ? (
                <RegionButton
                  iso={iso}
                  open={() => {
                    if (!busy) {
                      Keyboard.dismiss();
                      go("regions");
                    }
                  }}
                />
              ) : null
            }
            validate={(v) =>
              destination(v, sms ? iso : undefined)
                ? undefined
                : sms
                  ? businessError("PHONE")
                  : businessError("EMAIL")
            }
            submit={async (text) => {
              if (await consent()) await send(text);
            }}
            retryLabel="重新发送"
            button="获取验证码"
            waiting={!!dialog}
            busyLabel={sms ? "短信发送中…" : "邮件发送中…"}
            below={
              sms && (
                <Button
                  variant="text"
                  label={sms ? "使用邮箱登录" : "使用手机号登录"}
                  disabled={busy}
                  onPress={() => {
                    start("email");
                  }}
                />
              )
            }
            terms={terms}
          />
        )}
        {step === "verify" && challenge && (
          <Verify
            request={challenge}
            setBusy={setBusy}
            compact={compact}
            done={finish}
          />
        )}
        {step === "register" && ticket && (
          <Form
            title="创建你的账号"
            initial=""
            compact={compact}
            setBusy={setBusy}
            above={
              <View
                className="items-center"
                style={{ marginTop: compact ? 4 : size(32) }}
              >
                <Tap
                  disabled={busy}
                  accessibilityLabel="更换头像"
                  onPress={() =>
                    setAvatar(
                      avatar === null ? 0 : avatar === 8 ? null : avatar + 1,
                    )
                  }
                  className="items-center gap-2"
                >
                  {!compact &&
                    (avatar === null ? (
                      <View
                        className="rounded-full items-center justify-center"
                        style={{
                          width: 84,
                          height: 84,
                          backgroundColor: yellow,
                        }}
                      >
                        <Icon
                          name="plane"
                          color="#121316"
                          size={46}
                          fill="white"
                        />
                      </View>
                    ) : (
                      <Avatar
                        size={84}
                        uri={"https://mock.yellowtrip.example/photos/" + avatar}
                      />
                    ))}
                  <Label muted>更换头像</Label>
                </Tap>
              </View>
            }
            input={{
              placeholder: businessError("NICKNAME"),
              accessibilityLabel: "昵称",
              maxLength: 20,
            }}
            validate={(v) =>
              !v.trim() ? businessError("NICKNAME") : undefined
            }
            submit={async (nickname) =>
              closeAuth({
                ...(await api.register(ticket, nickname, avatar, proof)),
                googleLogin: googleRegistration,
              })
            }
            button="完成注册"
            busyLabel="注册中…"
          />
        )}
        {dialog && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: "#0008",
                justifyContent: "center",
                padding: 24,
              },
            ]}
          >
            <View
              style={{
                backgroundColor: c.card,
                borderRadius: 32,
                boxShadow: c.shadow,
                padding: 20,
                gap: 16,
              }}
            >
              <Label variant="heading" style={{ textAlign: "center" }}>
                {dialog.title}
              </Label>
              <Label muted style={{ textAlign: "center" }}>
                {dialog.body}
              </Label>
              <View className="flex-row gap-2">
                {dialog.cancel && (
                  <View className="flex-1">
                    <Button
                      label={dialog.cancel}
                      variant="secondary"
                      onPress={back}
                    />
                  </View>
                )}
                <View className="flex-1">
                  <Button
                    label={dialog.confirm}
                    onPress={() => {
                      show(undefined);
                      dialog.action?.();
                    }}
                  />
                </View>
              </View>
            </View>
          </View>
        )}
      </Animated.View>
    </Animated.View>
  );
}
