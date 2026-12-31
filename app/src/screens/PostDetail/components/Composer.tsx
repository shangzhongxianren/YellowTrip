import React, { useRef } from "react";
import { NetworkImage } from "../../../components/NetworkImage";
import { ImagePlus, Plus, X } from "lucide-react-native";
import { useCommentImages } from "../../../hooks/useCommentImages";
import { MAX_REVIEW_IMAGES } from "@yellow-trip/contract/schemas";
import {
  MentionInput,
  useMentionDraft,
} from "../../../components/MentionDraft";
import { MentionPicker } from "../../../components/MentionPicker";
import { View, ScrollView, Keyboard } from "react-native";
import { KeyboardStickyView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { useUI } from "../../../hooks/useUI";
import { Button, Label, Tap } from "../../../components";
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
  const { c, width, size, height } = useUI(),
    insets = useSafeAreaInsets();
  const draft = useMentionDraft();
  const { text, open, mentions } = draft;
  const { photos, select, pick, uploadAll, progress } = useCommentImages();
  const hasContent = !!text.trim() || photos.length > 0;
  const key = useRef(""),
    lock = useRef(false);
  function finish(value: Submission | null) {
    Keyboard.dismiss();
    close(value);
  }
  const mutation = useMutation({
    mutationFn: async () =>
      api.send(
        id,
        text.trim() || "[图片]",
        key.current,
        target?.id,
        await uploadAll(),
        mentions.map((p) => p.id),
      ),
    onSuccess: (result) => finish(result),
    onSettled: () => {
      lock.current = false;
    },
  });
  React.useEffect(() => {
    key.current = "";
  }, [photos, text]);
  function submit() {
    if (!hasContent || lock.current) return;
    lock.current = true;
    key.current ||= Date.now() + "_" + Math.random().toString(36).slice(2);
    mutation.mutate();
  }
  return (
    <KeyboardStickyView offset={{ opened: insets.bottom }}>
      <View
        className="rounded-t-[30px] px-5 pt-3 gap-3"
        style={{
          width,
          paddingBottom: insets.bottom + 10,
          backgroundColor: c.card,
          boxShadow: c.lift,
        }}
      >
        <View className="flex-row items-center justify-between">
          <Label variant="heading" lines={1} style={{ flex: 1 }}>
            {target ? "回复 " + target.author.nickname : "写评论"}
          </Label>
          <Button
            label="取消"
            variant="text"
            onPress={() => finish(null)}
            disabled={mutation.isPending}
          />
        </View>
        <View className="rounded-2xl" style={{ backgroundColor: c.soft }}>
          <MentionInput
            draft={draft}
            accessibilityLabel="评论内容"
            autoFocus
            multiline
            maxLength={1000}
            editable={!mutation.isPending}
            placeholder="有什么想法，展开说说"
            placeholderTextColor={c.sub}
            style={{
              fontSize: size(17),
              textAlignVertical: "top",
              minHeight: 70,
              maxHeight: 100,
              padding: 16,
              backgroundColor: c.soft,
              color: c.ink,
              borderRadius: 20,
            }}
          />
          {!!photos.length && (
            <ScrollView
              horizontal
              keyboardShouldPersistTaps="always"
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8, padding: 10 }}
            >
              {photos.map((p, i) => (
                <View key={p.uri}>
                  <NetworkImage
                    uri={p.uri}
                    style={{ width: 62, height: 62, borderRadius: 13 }}
                  />
                  <Tap
                    accessibilityLabel={"移除图片" + (i + 1)}
                    disabled={mutation.isPending}
                    onPress={() => select(photos.filter((x) => x !== p))}
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 0,
                      backgroundColor: "#0009",
                      padding: 4,
                      borderRadius: 14,
                    }}
                  >
                    <X color="white" size={14} />
                  </Tap>
                </View>
              ))}
              {photos.length < MAX_REVIEW_IMAGES && (
                <Tap
                  disabled={mutation.isPending}
                  accessibilityLabel="继续添加图片"
                  onPress={pick}
                  style={{
                    width: 62,
                    height: 62,
                    backgroundColor: c.card,
                    boxShadow: c.lift,
                    borderRadius: 13,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Plus color={c.ink} />
                </Tap>
              )}
            </ScrollView>
          )}
        </View>
        <View pointerEvents={mutation.isPending ? "none" : "auto"}>
          <MentionPicker
            draft={draft}
            leading={
              <Tap
                accessibilityLabel="添加图片"
                onPress={pick}
                disabled={photos.length >= MAX_REVIEW_IMAGES}
                style={{ padding: 9 }}
              >
                <ImagePlus color={c.ink} size={22} />
              </Tap>
            }
            trailing={
              <Button
                size="sm"
                label={mutation.isError ? "重试" : "发送"}
                disabled={!hasContent || draft.resolving}
                loading={mutation.isPending}
                onPress={submit}
              />
            }
          />
        </View>
        {!open && height >= 650 && (
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="always"
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "space-between",
            }}
          >
            {["👍", "🌹", "😂", "💯", "👏", "🥰", "😋", "🤔"].map((emoji) => (
              <Tap
                key={emoji}
                disabled={
                  mutation.isPending || text.length + emoji.length > 1000
                }
                onPress={() => {
                  key.current = "";
                  draft.insert(emoji);
                  mutation.reset();
                }}
                style={{ padding: 5 }}
              >
                <Label size={20}>{emoji}</Label>
              </Tap>
            ))}
          </ScrollView>
        )}
        <Label muted size={11}>
          {mutation.isError
            ? "未发送，请检查图片和提到的用户后重试"
            : progress
              ? "上传图片 " + progress + "/" + photos.length
              : "图片 " + photos.length + "/6   ·   " + text.length + "/1000"}
        </Label>
      </View>
    </KeyboardStickyView>
  );
}
