import { TextInput } from "../../../components/TextInput";
import React, { useState } from "react";
import { Keyboard, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Eye, EyeOff } from "lucide-react-native";
import {
  NewPassword,
  businessError,
  type PasswordPurpose,
} from "@yellow-trip/contract/schemas";
import { api } from "../../../api/client";
import { Button, Label, Tap } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import {
  destination,
  requestCode,
  forgetCode,
  mask,
  type CodeRequest,
} from "../helpers/account";
import { Verify } from "./Verify";
import { ErrorLine } from "./Form";

type Mode = PasswordPurpose | "login";
const titles = {
  login: "邮箱登录",
  signup: "注册邮箱账号",
  reset: "重置密码",
  change: "设置新密码",
};

export function EmailForm({
  email,
  consent,
  terms,
  done,
  setBusy,
}: {
  email?: string;
  consent?: () => Promise<boolean>;
  terms?: React.ReactNode;
  done: (result: Awaited<ReturnType<typeof api.verify>>) => void;
  setBusy: (value: boolean) => void;
}) {
  const { c, height } = useUI();
  const [mode, setMode] = useState<Mode>(email ? "change" : "login");
  const [address, setAddress] = useState(email ?? "");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [visible, reveal] = useState(false);
  const [error, setError] = useState<string>();
  const [request, setRequest] = useState<CodeRequest>();
  const [pending, setPending] = useState(false);
  const login = mode === "login";
  function busy(value: boolean) {
    setPending(value);
    setBusy(value);
  }
  function switchMode(next: Mode) {
    setMode(next);
    setPassword("");
    setRepeat("");
    reveal(false);
    setError(undefined);
    setRequest(undefined);
  }
  async function submit() {
    if (pending) return;
    const account = destination(address);
    if (!account) return setError(businessError("EMAIL"));
    if (!password) return setError("请输入密码");
    if (!login && !NewPassword.safeParse(password).success)
      return setError("密码至少 8 个字符，最多 72 字节，不能全为空格");
    if (!login && password !== repeat) return setError("两次输入的密码不一致");
    Keyboard.dismiss();
    setError(undefined);
    busy(true);
    try {
      if (consent && !(await consent())) return;
      if (login) done(await api.passwordLogin(account.address, password));
      else {
        reveal(false);
        setRequest(await requestCode(account));
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : businessError("AUTH_UNAVAILABLE"),
      );
    } finally {
      busy(false);
    }
  }
  const input = { fontSize: 16, color: c.ink, flex: 1, paddingVertical: 13 };
  type Field = "address" | "password" | "repeat";
  const [focused, setFocused] = useState<Field>();
  const row = (field: Field) => ({
    borderWidth: 1,
    borderColor: focused === field ? c.gold : c.line,
    backgroundColor: c.card,
    borderRadius: 13,
    boxShadow: focused === field ? c.glow : undefined,
    paddingHorizontal: 14,
    flexDirection: "row" as const,
    alignItems: "center" as const,
  });
  if (request && mode !== "login")
    return (
      <>
        <Verify
          request={request}
          setBusy={busy}
          compact={height < 550}
          done={done}
          verify={async (id, code) => {
            try {
              return await api.confirmPassword(id, code, mode, password);
            } catch (e) {
              if (
                e instanceof Error &&
                "code" in e &&
                [
                  "PASSWORD_REJECTED",
                  "PASSWORD_GOOGLE",
                  "EMAIL_REGISTERED",
                  "EMAIL_UNREGISTERED",
                ].includes(String(e.code))
              ) {
                forgetCode(request);
                switchMode(
                  e.code === "PASSWORD_REJECTED"
                    ? mode
                    : email
                      ? "change"
                      : "login",
                );
                setError(e.message);
              }
              throw e;
            }
          }}
        />
        <Button
          variant="text"
          label={email ? "重新输入密码" : "返回邮箱登录"}
          disabled={pending}
          onPress={() => switchMode(email ? "change" : "login")}
        />
      </>
    );
  return (
    <KeyboardAwareScrollView
      keyboardShouldPersistTaps="handled"
      bottomOffset={96}
      contentContainerStyle={{
        flexGrow: 1,
        paddingTop: height < 550 ? 4 : 22,
        paddingBottom: 16,
      }}
    >
      <View style={{ gap: 14 }}>
        <Label bold size={25}>
          {titles[mode]}
        </Label>
        {email ? (
          <Label muted>
            验证码将发送至 {mask({ channel: "email", address: email })}
            ，验证后修改密码，其他设备需重新登录。
          </Label>
        ) : (
          <View style={row("address")}>
            <TextInput
              accessibilityLabel="邮箱地址"
              placeholder="请输入邮箱地址"
              placeholderTextColor={c.sub}
              style={input}
              keyboardType="email-address"
              autoComplete="email"
              autoCorrect={false}
              autoCapitalize="none"
              maxLength={254}
              editable={!pending}
              onFocus={() => setFocused("address")}
              onBlur={() => setFocused(undefined)}
              value={address}
              onChangeText={(v) => {
                setAddress(v);
                setError(undefined);
              }}
            />
          </View>
        )}
        <View style={row("password")}>
          <TextInput
            accessibilityLabel={login ? "密码" : "新密码"}
            placeholder={login ? "请输入密码" : "新密码，至少 8 个字符"}
            placeholderTextColor={c.sub}
            style={input}
            secureTextEntry={!visible}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={login ? "current-password" : "new-password"}
            maxLength={128}
            editable={!pending}
            onFocus={() => setFocused("password")}
            onBlur={() => setFocused(undefined)}
            value={password}
            onChangeText={(v) => {
              setPassword(v);
              setError(undefined);
            }}
            onSubmitEditing={login ? submit : undefined}
          />
          <Tap
            accessibilityLabel={visible ? "隐藏密码" : "显示密码"}
            onPress={() => reveal(!visible)}
            style={{ padding: 10, marginRight: -8 }}
          >
            {visible ? (
              <EyeOff size={19} color={c.sub} />
            ) : (
              <Eye size={19} color={c.sub} />
            )}
          </Tap>
        </View>
        {!login && (
          <View style={row("repeat")}>
            <TextInput
              accessibilityLabel="确认密码"
              placeholder="请再次输入新密码"
              placeholderTextColor={c.sub}
              style={input}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              maxLength={128}
              editable={!pending}
              onFocus={() => setFocused("repeat")}
              onBlur={() => setFocused(undefined)}
              value={repeat}
              onChangeText={(v) => {
                setRepeat(v);
                setError(undefined);
              }}
              onSubmitEditing={submit}
            />
          </View>
        )}
        {mode === "signup" && (
          <Label muted size={13}>
            注册后请查收六位邮箱验证码，验证通过后完善资料。
          </Label>
        )}
        {mode === "reset" && (
          <Label muted size={13}>
            已有账号首次设置密码或忘记密码，都可通过邮箱验证码确认。
          </Label>
        )}
      </View>
      <ErrorLine message={error} />
      <Button
        size="lg"
        loading={pending}
        disabled={pending}
        label={
          login
            ? "登录"
            : mode === "signup"
              ? "注册并发送验证码"
              : "发送邮箱验证码"
        }
        onPress={submit}
      />
      {!email && (
        <View
          className="flex-row items-center justify-between"
          style={{ marginTop: 8 }}
        >
          <Button
            variant="text"
            disabled={pending}
            label={login ? "注册账号" : "返回登录"}
            onPress={() => switchMode(login ? "signup" : "login")}
          />
          {login && (
            <Button
              variant="text"
              disabled={pending}
              label="忘记密码"
              onPress={() => switchMode("reset")}
            />
          )}
        </View>
      )}
      {terms && (
        <View style={{ marginTop: "auto", paddingTop: 20 }}>{terms}</View>
      )}
    </KeyboardAwareScrollView>
  );
}
