import React, { useState } from "react";
import { View, Alert, Switch, Keyboard } from "react-native";
import { useCommentImages } from "../hooks/useCommentImages";
import { MentionInput, useMentionDraft } from "../components/MentionDraft";
import { MentionPicker } from "../components/MentionPicker";
import { NetworkImage } from "../components/NetworkImage";
import { Camera, Star, X } from "lucide-react-native";
import { ScrollView } from "react-native";
import { useReanimatedKeyboardAnimation } from "react-native-keyboard-controller";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { StackScreenProps } from "@react-navigation/stack";
import type { Routes } from "../navigation";
import { MAX_REVIEW_IMAGES } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { useUI } from "../hooks/useUI";
import { guard, useAuthStore } from "../auth/store";
import { Tap, Label, yellow } from "../components";
const moods = ["😡 很糟糕", "😞 较差", "😐 一般", "🙂 还可以", "😍 很棒"];
const accent = yellow;
export function WriteReview({
  route,
  navigation,
}: StackScreenProps<Routes, "WriteReview">) {
  const { target, name } = route.params,
    { c, dark, width } = useUI(),
    { bottom } = useSafeAreaInsets(),
    { height } = useReanimatedKeyboardAnimation();
  const keyboard = useAnimatedStyle(() => ({
    paddingBottom: Math.max(bottom, -height.value),
  }));
  const [score, rate] = useState(0),
    [anonymous, hide] = useState(false);
  const draft = useMentionDraft();
  const { text: content, mentions } = draft;
  const { photos, select, progress, pick, uploadAll } = useCommentImages();
  const cache = useQueryClient();

  const send = useMutation({
    mutationFn: async () => {
      const images = await uploadAll();
      await api.review(target, {
        content: content.trim(),
        score,
        images,
        mentionIds: mentions.map((m) => m.id),
        anonymous,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["reviews", target.shopId] }),
        cache.invalidateQueries({ queryKey: ["shop", target.shopId] }),
      ]);
      if (navigation.isFocused()) navigation.goBack();
    },
    onError: () => {
      Alert.alert("评价未发布", "请检查网络或照片后重试，已保留填写内容。");
    },
  });
  const user = useAuthStore((s) => s.session?.userId);
  React.useEffect(() => {
    if (!user && navigation.isFocused()) navigation.goBack();
  }, [user, navigation]);
  if (!user) return null;
  const side = Math.floor((width - 76) / 3);
  return (
    <Animated.View style={[{ flex: 1, backgroundColor: c.honey }, keyboard]}>
      <View className="flex-row p-4 gap-4 items-center">
        <Tap disabled={send.isPending} onPress={() => navigation.goBack()}>
          <Label>取消</Label>
        </Tap>
        <Label
          lines={1}
          style={{ flex: 1, textAlign: "center" }}
          bold
          size={17}
        >
          {name}
        </Label>
        <Label muted size={12}>
          评价
        </Label>
      </View>
      <ScrollView
        style={{ flex: 1, backgroundColor: c.page }}
        keyboardShouldPersistTaps="handled"
      >
        <View pointerEvents={send.isPending ? "none" : "auto"}>
          <View
            className="flex-row justify-between items-center"
            style={{
              backgroundColor: c.honey,
              paddingHorizontal: 12,
              paddingTop: 16,
              paddingBottom: 44,
            }}
          >
            {moods.map((m, i) => (
              <Tap
                key={m}
                accessibilityLabel={i + 1 + " 星"}
                accessibilityState={{ selected: i === score - 1 }}
                style={{ width: "20%", alignItems: "center", gap: 9 }}
                onPress={() => rate(i + 1)}
              >
                <Label
                  size={12}
                  color={score === i + 1 ? c.gold : c.sub}
                  bold={score === i + 1}
                >
                  {m}
                </Label>
                <View
                  style={{
                    padding: 5,
                    backgroundColor:
                      i < score ? accent : dark ? "#514B48" : "#CFC4BE",
                    borderRadius: 11,
                  }}
                >
                  <Star
                    fill={i < score ? "#442D00" : "white"}
                    color="transparent"
                    size={23}
                  />
                </View>
              </Tap>
            ))}
          </View>
          <View
            style={{
              marginHorizontal: 12,
              marginTop: -22,
              backgroundColor: c.card,
              borderRadius: 22,
              boxShadow: c.shadow,
              padding: 16,
              gap: 12,
            }}
          >
            <MentionInput
              draft={draft}
              accessibilityLabel="评价内容"
              editable={!send.isPending}
              style={{
                height: 166,
                textAlignVertical: "top",
                color: c.ink,
                fontSize: 16,
                lineHeight: 25,
                padding: 0,
              }}
              multiline
              placeholder={
                target.itemId
                  ? "分享这次体验，有什么值得推荐？"
                  : "环境怎么样？服务满意吗？有什么值得推荐？"
              }
              placeholderTextColor={c.sub}
              maxLength={1000}
            />
            <MentionPicker draft={draft} />
            <Label muted size={11} style={{ textAlign: "right" }}>
              {content.length} / 1000
            </Label>
            <View className="flex-row flex-wrap gap-2">
              {photos.map((p, i) => (
                <View
                  key={p.uri}
                  style={{
                    width: side,
                    height: side,
                    borderRadius: 15,
                    overflow: "hidden",
                  }}
                >
                  <NetworkImage uri={p.uri} style={{ flex: 1 }} />
                  <Tap
                    accessibilityLabel={"移除第" + (i + 1) + "张"}
                    onPress={() => select(photos.filter((_, n) => n !== i))}
                    style={{
                      position: "absolute",
                      right: 0,
                      top: 0,
                      padding: 5,
                      backgroundColor: "#17171799",
                      borderBottomLeftRadius: 9,
                    }}
                  >
                    <X color="white" size={15} />
                  </Tap>
                </View>
              ))}
              {photos.length < MAX_REVIEW_IMAGES && (
                <Tap
                  accessibilityLabel="添加照片"
                  onPress={() => void pick()}
                  className="items-center justify-center gap-1"
                  style={{
                    width: side,
                    height: side,
                    borderRadius: 15,
                    backgroundColor: c.soft,
                  }}
                >
                  <Camera color={c.ink} size={23} />
                  <Label size={11}>
                    照片 {photos.length}/{MAX_REVIEW_IMAGES}
                  </Label>
                </Tap>
              )}
            </View>
          </View>
          <View
            className="flex-row items-center gap-3"
            style={{
              backgroundColor: c.card,
              borderRadius: 19,
              boxShadow: c.shadow,
              margin: 12,
              padding: 16,
            }}
          >
            <Label bold>匿名评价</Label>
            <Label size={12} muted style={{ flex: 1 }}>
              隐藏头像和昵称
            </Label>
            <Switch
              accessibilityLabel="匿名评价"
              value={anonymous}
              onValueChange={hide}
              thumbColor={anonymous ? "#674900" : "#FAFAFA"}
              trackColor={{ true: accent }}
            />
          </View>
        </View>
      </ScrollView>
      <View style={{ padding: 12, backgroundColor: c.card }}>
        <Tap
          disabled={
            !score || !content.trim() || send.isPending || draft.resolving
          }
          onPress={async () => {
            Keyboard.dismiss();
            if ((await guard()) && navigation.isFocused()) send.mutate();
          }}
          style={{
            height: 48,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: accent,
            borderRadius: 26,
            boxShadow: c.glow,
          }}
        >
          <Label bold size={16} color="#231B00">
            {send.isPending
              ? progress
                ? "上传照片 " + progress + "/" + photos.length
                : "发布中…"
              : "发布评价"}
          </Label>
        </Tap>
      </View>
    </Animated.View>
  );
}
