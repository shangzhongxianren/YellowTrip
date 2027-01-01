import { TextInput } from "../../../components/TextInput";
import { businessError } from "@yellow-trip/contract/schemas";
import React, { useState, useRef } from "react";
import { View, type TextInputProps, Keyboard } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useForm } from "@tanstack/react-form";
import Animated, { FadeInDown, FadeOut } from "react-native-reanimated";
import { X } from "lucide-react-native";
import { useUI } from "../../../hooks/useUI";
import { Button, Label, Tap } from "../../../components";

export function ErrorLine({ message }: { message?: string }) {
  const { c } = useUI();
  return (
    <View
      style={{ minHeight: 39, paddingTop: 7 }}
      accessibilityLiveRegion="polite"
    >
      {message && (
        <Animated.View
          entering={FadeInDown.duration(190).withInitialValues({
            opacity: 0,
            transform: [{ translateY: 4 }],
          })}
          exiting={FadeOut.duration(110)}
        >
          <Label size={13} color={c.danger}>
            {message}
          </Label>
        </Animated.View>
      )}
    </View>
  );
}
export function Form({
  initial,
  title,
  input,
  validate,
  submit,
  button,
  busyLabel,
  change,
  prefix,
  above,
  below,
  terms,
  compact,
  setBusy,
  retryLabel,
  waiting,
}: {
  retryLabel?: string;
  waiting?: boolean;
  initial: string;
  title: string;
  input: TextInputProps;
  validate: (value: string) => string | undefined;
  submit: (text: string) => Promise<void>;
  button: string;
  busyLabel: string;
  change?: (text: string) => void;
  prefix?: React.ReactNode;
  above?: React.ReactNode;
  below?: React.ReactNode;
  terms?: React.ReactNode;
  compact: boolean;
  setBusy: (value: boolean) => void;
}) {
  const { size, c } = useUI();
  const [error, setError] = useState<string>();
  const [focused, setFocused] = useState(false);
  const ref = useRef<TextInput>(null);
  const [actionsHeight, setActionsHeight] = useState(0);
  const [termsHeight, setTermsHeight] = useState(0);
  const form = useForm({
    defaultValues: { text: initial },
    onSubmit: async ({ value }) => {
      setError(undefined);
      setBusy(true);
      try {
        await submit(value.text.trim());
      } catch (e) {
        setError(e instanceof Error ? e.message : businessError("NETWORK"));
      } finally {
        setBusy(false);
      }
    },
  });
  const submitting = useRef(false);
  const handle = async () => {
    if (submitting.current) return;
    submitting.current = true;
    Keyboard.dismiss();
    try {
      await form.handleSubmit();
    } finally {
      submitting.current = false;
    }
  };
  return (
    <form.Subscribe selector={(s) => s.isSubmitting}>
      {(busy) => (
        <KeyboardAwareScrollView
          keyboardShouldPersistTaps="handled"
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingTop: compact ? 4 : size(31),
          }}
          bottomOffset={
            actionsHeight + 16 + (compact ? 0 : Math.min(termsHeight, 80))
          }
          showsVerticalScrollIndicator={false}
        >
          <Label size={25} bold>
            {title}
          </Label>
          {above}
          <form.Field
            name="text"
            validators={{
              onBlur: ({ value }) => validate(value),
              onSubmit: ({ value }) => validate(value),
            }}
          >
            {(field) => {
              const clear = () => {
                if (field.state.meta.errors.length)
                  field.setErrorMap({
                    onBlur: undefined,
                    onSubmit: undefined,
                  });
                setError(undefined);
              };
              const update = (value: string) => {
                clear();
                field.handleChange(value);
                change?.(value);
              };
              return (
                <>
                  <View
                    className="flex-row items-center"
                    style={{
                      marginTop: compact ? 10 : above ? 24 : size(46),
                      borderBottomColor: focused ? c.gold : c.line,
                      borderBottomWidth: 1,
                      minHeight: 54,
                    }}
                  >
                    {prefix}
                    <TextInput
                      {...input}
                      ref={ref}
                      autoCapitalize="none"
                      autoCorrect={false}
                      placeholderTextColor={c.sub}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        color: c.ink,
                        fontSize: size(17),
                        paddingVertical: 12,
                      }}
                      returnKeyType="done"
                      editable={!busy}
                      value={field.state.value}
                      onChangeText={update}
                      onBlur={() => {
                        setFocused(false);
                        field.handleBlur();
                      }}
                      onFocus={() => {
                        setFocused(true);
                        clear();
                      }}
                      onSubmitEditing={handle}
                    />
                    {!!field.state.value && (
                      <Tap
                        accessibilityLabel="清空输入"
                        disabled={busy}
                        onPress={() => {
                          update("");
                          ref.current?.focus();
                        }}
                        style={{
                          height: 44,
                          width: 44,
                          alignItems: "flex-end",
                          justifyContent: "center",
                        }}
                      >
                        <X color={c.sub} size={18} />
                      </Tap>
                    )}
                  </View>
                  <View
                    onLayout={(e) =>
                      setActionsHeight(e.nativeEvent.layout.height)
                    }
                  >
                    <ErrorLine
                      message={error || field.state.meta.errors.find(Boolean)}
                    />
                    <View
                      style={{ paddingTop: compact ? 4 : 12, paddingBottom: 8 }}
                    >
                      <Button
                        size="lg"
                        disabled={waiting}
                        loading={busy && !waiting}
                        label={
                          busy && !waiting
                            ? busyLabel
                            : error && retryLabel
                              ? retryLabel
                              : button
                        }
                        onPress={handle}
                      />
                      {below}
                    </View>
                  </View>
                </>
              );
            }}
          </form.Field>
          {terms && (
            <View
              style={{ marginTop: "auto" }}
              onLayout={(e) => setTermsHeight(e.nativeEvent.layout.height)}
            >
              {terms}
            </View>
          )}
        </KeyboardAwareScrollView>
      )}
    </form.Subscribe>
  );
}
