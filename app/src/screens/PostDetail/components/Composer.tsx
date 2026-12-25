import React, { useRef, useState } from "react";
import { View, TextInput, Keyboard } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { useUI } from "../../../hooks/useUI";
import { Button, Label } from "../../../components";
import type { Reply } from "@yellow-trip/contract/schemas";

type Submission = Awaited<ReturnType<typeof api.send>>;
export function Composer({
  id,
  target,
  close,
}: {
  id: string;
  target?: Reply;
  close: (value: Submission | null) => void;
}) {
  const { c, width, size } = useUI(),
    insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const key = useRef(""),
    lock = useRef(false);
  function finish(value: Submission | null) {
    Keyboard.dismiss();
    close(value);
  }
  const mutation = useMutation({
    mutationFn: () => api.send(id, text, key.current, target?.id),
    onSuccess: (result) => finish(result),
    onSettled: () => {
      lock.current = false;
    },
  });
  function submit() {
    if (!text.trim() || lock.current) return;
    lock.current = true;
    key.current ||= Date.now() + "_" + Math.random().toString(36).slice(2);
    mutation.mutate();
  }
  return (
    <KeyboardStickyView offset={{ opened: insets.bottom }}>
      <View
        className="rounded-t-3xl px-4 pt-2 gap-2"
        style={{
          width,
          paddingBottom: insets.bottom + 10,
          backgroundColor: c.card,
        }}
      >
        <View className="flex-row items-center justify-between">
          <Label size={16} bold lines={1} style={{ flex: 1 }}>
            {target ? "回复 " + target.author.nickname : "写评论"}
          </Label>
          <Button
            label="取消"
            variant="text"
            onPress={() => finish(null)}
            disabled={mutation.isPending}
          />
        </View>
        <TextInput
          accessibilityLabel="评论内容"
          autoFocus
          multiline
          maxLength={1000}
          editable={!mutation.isPending}
          value={text}
          onChangeText={(v) => {
            key.current = "";
            setText(v);
            mutation.reset();
          }}
          placeholder="说点什么…"
          placeholderTextColor={c.sub}
          style={{
            fontSize: size(16),
            textAlignVertical: "top",
            minHeight: 92,
            maxHeight: 156,
            padding: 12,
            backgroundColor: c.soft,
            color: c.ink,
            borderRadius: 12,
          }}
        />
        <View className="flex-row items-center justify-between">
          <Label muted size={13}>
            {mutation.isError ? "未发送，内容已保留" : text.length + " / 1000"}
          </Label>
          <Button
            label={mutation.isError ? "重试" : "发送"}
            disabled={!text.trim()}
            loading={mutation.isPending}
            onPress={submit}
          />
        </View>
      </View>
    </KeyboardStickyView>
  );
}
