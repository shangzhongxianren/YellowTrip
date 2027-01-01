import { TextInput } from "./TextInput";
import React from "react";
import { View, type TextInputProps } from "react-native";
import { Search, X } from "lucide-react-native";
import { Label, Tap } from "./index";
import { useUI } from "../hooks/useUI";

export const gutter = 18;

export function DiscoverySearch({
  submit,
  clear,
  ...props
}: TextInputProps & { submit: () => void; clear?: () => void }) {
  const { c, size } = useUI();
  return (
    <View
      className="flex-row items-center"
      style={{
        flex: 1,
        backgroundColor: c.soft,
        minHeight: 46,
        borderRadius: 13,
      }}
    >
      <Tap
        accessibilityLabel="搜索"
        onPress={submit}
        style={{
          width: 44,
          minHeight: 44,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Search size={19} strokeWidth={1.75} color={c.sub} />
      </Tap>
      <TextInput
        {...props}
        returnKeyType="search"
        maxLength={80}
        onSubmitEditing={submit}
        placeholderTextColor={c.sub}
        style={{
          fontSize: size(14),
          flex: 1,
          minWidth: 0,
          padding: 0,
          paddingRight: clear ? 0 : 12,
          color: c.ink,
        }}
      />
      {clear && (
        <Tap
          accessibilityLabel="清除搜索"
          onPress={clear}
          style={{
            width: 44,
            minHeight: 44,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={18} color={c.sub} />
        </Tap>
      )}
    </View>
  );
}
export function Choice({
  title,
  active,
  select,
}: {
  title: string;
  active: boolean;
  select: () => void;
}) {
  const { c } = useUI();
  return (
    <Tap
      accessibilityState={{ selected: active }}
      onPress={select}
      style={{ minHeight: 44, justifyContent: "center" }}
    >
      <View
        style={{
          backgroundColor: active ? c.ink : c.soft,
          borderRadius: 10,
          paddingHorizontal: 14,
          paddingVertical: 8,
        }}
      >
        <Label bold={active} color={active ? c.card : c.ink} size={13}>
          {title}
        </Label>
      </View>
    </Tap>
  );
}
