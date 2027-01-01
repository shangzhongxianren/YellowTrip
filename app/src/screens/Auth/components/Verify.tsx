import { TextInput } from "../../../components/TextInput";
import { businessError } from "@yellow-trip/contract/schemas";
import React, { useEffect, useRef, useState } from "react";
import { View, AppState } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useForm } from "@tanstack/react-form";
import { api } from "../../../api/client";
import {
  mask,
  remaining,
  requestCode,
  forgetCode,
  type CodeRequest,
} from "../helpers/account";
import { useUI } from "../../../hooks/useUI";
import { Button, Label, Spinner, yellow } from "../../../components";
import { ErrorLine } from "./Form";
export function Verify({
  request,
  verify = api.verify,
  done,
  setBusy,
  compact,
}: {
  verify?: typeof api.verify;
  request: CodeRequest;
  done: (result: Awaited<ReturnType<typeof api.verify>>) => void;
  setBusy: (busy: boolean) => void;
  compact: boolean;
}) {
  const { c } = useUI();
  const [current, setCurrent] = useState(request);
  const [seconds, setSeconds] = useState(() => remaining(current));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string>();
  const [focus, setFocus] = useState(true);
  const lock = useRef(false);
  const input = useRef<TextInput>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      const secondsLeft = remaining(current);
      setSeconds(secondsLeft);
      if (secondsLeft > 0)
        timer = setTimeout(
          update,
          Math.max(
            16,
            current.deadline - Date.now() - (secondsLeft - 1) * 1000,
          ),
        );
    };
    update();
    const sub = AppState.addEventListener("change", update);
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [current]);
  const form = useForm({
    defaultValues: { code: "" },
    onSubmit: async ({ value }) => {
      if (lock.current) return;
      lock.current = true;
      setBusy(true);
      setError(undefined);
      try {
        const result = await verify(current.challengeId, value.code);
        forgetCode(current);
        done(result);
      } catch (e) {
        form.reset();
        setError(
          e instanceof Error ? e.message : businessError("AUTH_UNAVAILABLE"),
        );
        requestAnimationFrame(() => input.current?.focus());
      } finally {
        lock.current = false;
        setBusy(false);
      }
    },
  });
  async function resend() {
    if (lock.current || remaining(current)) return;
    lock.current = true;
    setBusy(true);
    setSending(true);
    setError(undefined);
    try {
      const next = await requestCode(current.account);
      setCurrent(next);
      setSeconds(remaining(next));
      form.reset();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : businessError("AUTH_UNAVAILABLE"),
      );
    } finally {
      lock.current = false;
      setBusy(false);
      setSending(false);
      requestAnimationFrame(() => input.current?.focus());
    }
  }
  return (
    <KeyboardAwareScrollView
      bottomOffset={92}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingTop: compact ? 4 : 28 }}
    >
      <Label size={25} bold>
        请输入验证码
      </Label>
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(busy) => (
          <>
            <View
              className="flex-row items-center justify-between gap-2"
              style={{ marginTop: 10 }}
            >
              <Label muted size={13} style={{ flex: 1 }}>
                已发送至 {mask(current.account)}
              </Label>
              <Button
                variant="secondary"
                size="sm"
                label={seconds ? "重新获取 (" + seconds + ")" : "重新获取"}
                loading={sending}
                disabled={busy || seconds > 0}
                onPress={resend}
              />
            </View>
            <form.Field
              name="code"
              validators={{
                onBlur: ({ value }) =>
                  value && value.length < 6
                    ? businessError("CODE_REQUIRED")
                    : undefined,
                onSubmit: ({ value }) =>
                  /^\d{6}$/.test(value)
                    ? undefined
                    : businessError("CODE_REQUIRED"),
              }}
            >
              {(field) => {
                const digits = field.state.value;
                return (
                  <>
                    <View style={{ marginTop: compact ? 8 : 30 }}>
                      <View pointerEvents="none" className="flex-row gap-2">
                        {Array.from({ length: 6 }, (_, i) => (
                          <View
                            key={i}
                            className="flex-1 items-center justify-center"
                            style={{
                              height: 56,
                              borderRadius: 13,
                              backgroundColor:
                                focus && digits.length === i ? c.honey : c.card,
                              borderBottomWidth: 2,
                              borderBottomColor: error
                                ? c.danger
                                : focus && digits.length === i
                                  ? yellow
                                  : c.line,
                            }}
                          >
                            <Label bold size={25}>
                              {digits[i] ?? ""}
                            </Label>
                            {focus && digits.length === i && (
                              <View
                                style={{
                                  width: 2,
                                  height: 24,
                                  backgroundColor: yellow,
                                  position: "absolute",
                                }}
                              />
                            )}
                          </View>
                        ))}
                      </View>
                      <TextInput
                        ref={input}
                        autoFocus
                        accessibilityLabel="六位验证码"
                        keyboardType="number-pad"
                        textContentType="oneTimeCode"
                        autoComplete={
                          current.account.channel === "sms"
                            ? "sms-otp"
                            : "one-time-code"
                        }
                        caretHidden
                        contextMenuHidden={false}
                        style={{
                          position: "absolute",
                          inset: 0,
                          opacity: 0.01,
                          fontSize: 18,
                        }}
                        value={digits}
                        onFocus={() => {
                          if (field.state.meta.errors.length)
                            field.setErrorMap({
                              onBlur: undefined,
                              onSubmit: undefined,
                            });
                          setFocus(true);
                          setError(undefined);
                        }}
                        onBlur={() => {
                          setFocus(false);
                          field.handleBlur();
                        }}
                        onChangeText={(text) => {
                          if (lock.current) return;
                          const code = text.replace(/\D/g, "").slice(0, 6);
                          setError(undefined);
                          if (field.state.meta.errors.length)
                            field.setErrorMap({
                              onBlur: undefined,
                              onSubmit: undefined,
                            });
                          field.handleChange(code);
                          if (code.length === 6) void form.handleSubmit();
                        }}
                      />
                    </View>
                    <ErrorLine message={error || field.state.meta.errors[0]} />
                  </>
                );
              }}
            </form.Field>
            {busy ? (
              <View className="flex-row items-center gap-2">
                <Spinner />
                <Label>正在验证…</Label>
              </View>
            ) : (
              <Label muted size={13}>
                {current.account.channel === "sms"
                  ? "没收到短信？请核对区号和手机号"
                  : "没收到邮件？请检查垃圾邮件文件夹"}
              </Label>
            )}
          </>
        )}
      </form.Subscribe>
    </KeyboardAwareScrollView>
  );
}
