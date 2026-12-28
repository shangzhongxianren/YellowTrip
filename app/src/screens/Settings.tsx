import React, { useState } from "react";
import {
  View,
  ScrollView,
  Switch,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { ChevronLeft, ChevronRight, Check } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import * as Picker from "expo-image-picker";
import type { AccountSettings } from "@yellow-trip/contract/schemas";
import { api } from "../api/client";
import { guard, logout, updateNickname, useAuthStore } from "../auth/store";
import { useUI } from "../hooks/useUI";
import { uploadImage } from "../hooks/useCommentImages";
import { useTrip } from "../store";
import { useTripNav, type Routes } from "../navigation";
import { Tap, Label, Button, Portrait, Spinner } from "../components";

type Data = typeof AccountSettings._output;
const titles = {
  profile: "个人资料",
  notifications: "消息通知设置",
  general: "通用",
};
function Group({ children }: { children: React.ReactNode }) {
  const { c } = useUI();
  return (
    <View
      style={{
        backgroundColor: c.card,
        borderRadius: 13,
        paddingHorizontal: 15,
      }}
    >
      {children}
    </View>
  );
}
function Row({
  name,
  onPress,
  children,
  divider = false,
}: {
  name: string;
  onPress?: () => void;
  children?: React.ReactNode;
  divider?: boolean;
}) {
  const { c } = useUI();
  const line = (
    <View
      style={{
        minHeight: 54,
        paddingVertical: 10,
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        borderTopWidth: divider ? StyleSheet.hairlineWidth : 0,
        borderColor: c.line,
      }}
    >
      <Label size={16} style={{ flex: 1 }}>
        {name}
      </Label>
      {children}
      {onPress && !children && <ChevronRight size={17} color={c.sub} />}
    </View>
  );
  return onPress ? (
    <Tap onPress={onPress} accessibilityLabel={name}>
      {line}
    </Tap>
  ) : (
    line
  );
}
function General() {
  const { theme, setTheme } = useTrip();
  return (
    <>
      <Label muted style={{ paddingLeft: 14 }}>
        外观
      </Label>
      <Group>
        {(["system", "light", "dark"] as const).map((mode, i) => (
          <Row
            key={mode}
            name={["跟随系统", "浅色", "深色"][i]}
            divider={i > 0}
            onPress={() => setTheme(mode)}
          >
            <Check
              color={theme === mode ? "#F36A2E" : "transparent"}
              size={20}
            />
          </Row>
        ))}
      </Group>
    </>
  );
}
function ProfileEditor({ data, uid }: { data: Data; uid: string }) {
  const { c } = useUI(),
    nav = useTripNav(),
    cache = useQueryClient();
  const [name, setName] = useState(data.nickname);
  const [photo, setPhoto] = useState<Picker.ImagePickerAsset>();
  async function pick() {
    try {
      const result = await Picker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      if (!result.canceled) setPhoto(result.assets[0]);
    } catch {
      Alert.alert("暂时无法读取相册");
    }
  }
  const save = useMutation({
    mutationFn: async () => {
      const avatarUrl = photo ? await uploadImage(photo) : data.avatarUrl;
      if (useAuthStore.getState().session?.userId !== uid)
        throw Error("请重新登录");
      const profile = { nickname: name.trim(), avatarUrl };
      await api.editProfile(profile);
      return profile;
    },
    onSuccess: (profile) => {
      if (useAuthStore.getState().session?.userId !== uid) return;
      updateNickname(uid, profile.nickname);
      cache.setQueryData<Data>(
        ["settings", uid],
        (old) => old && { ...old, ...profile },
      );
      void cache.invalidateQueries({
        predicate: (q) =>
          [
            "person",
            "feed",
            "post",
            "connections",
            "saved",
            "messages",
            "comments",
            "shop",
          ].includes(String(q.queryKey[0])),
      });
      if (nav.isFocused()) nav.goBack();
    },
  });
  return (
    <>
      <Group>
        <Row name="头像" onPress={save.isPending ? undefined : pick}>
          <Portrait uri={photo?.uri ?? data.avatarUrl} name={name} size={56} />
          <ChevronRight color={c.sub} size={17} />
        </Row>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            minHeight: 56,
            gap: 16,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderColor: c.line,
          }}
        >
          <Label size={16}>昵称</Label>
          <TextInput
            accessibilityLabel="昵称"
            placeholder="请输入昵称"
            placeholderTextColor={c.sub}
            style={{
              flex: 1,
              textAlign: "right",
              fontSize: 16,
              color: c.ink,
              paddingVertical: 12,
            }}
            maxLength={20}
            value={name}
            editable={!save.isPending}
            onChangeText={setName}
          />
        </View>
      </Group>
      <Label muted size={12} style={{ paddingHorizontal: 14 }}>
        点击头像从相册选择图片，昵称最多 20 个字符。
      </Label>
      {save.error && <Label color="#DF4949">{save.error.message}</Label>}
      <Button
        label="保存"
        loading={save.isPending}
        disabled={!name.trim() || (!photo && name.trim() === data.nickname)}
        onPress={() => save.mutate()}
      />
    </>
  );
}
function Notifications({ data, uid }: { data: Data; uid: string }) {
  const cache = useQueryClient();
  const toggle = useMutation({
    mutationFn: api.commentNotifications,
    onSuccess: (_, active) =>
      cache.setQueryData<Data>(
        ["settings", uid],
        (old) => old && { ...old, commentNotifications: active },
      ),
  });
  return (
    <>
      <Group>
        <Row name="评论通知">
          <Switch
            accessibilityLabel="评论通知"
            value={
              toggle.isPending ? toggle.variables : data.commentNotifications
            }
            disabled={toggle.isPending}
            onValueChange={(v) => toggle.mutate(v)}
            trackColor={{ true: "#FA783F", false: "#BFC3CB" }}
            thumbColor="#FFFFFF"
          />
        </Row>
      </Group>
      <Label muted size={13} style={{ paddingHorizontal: 14 }}>
        关闭后，不再接收新评论、回复和评论中 @ 你的提醒。已有消息不受影响。
      </Label>
      {toggle.error && <Label color="#DF4949">{toggle.error.message}</Label>}
    </>
  );
}
function AccountPanel({ uid, profile }: { uid: string; profile: boolean }) {
  const q = useQuery({ queryKey: ["settings", uid], queryFn: api.settings });
  if (!q.data)
    return q.isError ? (
      <Button label="重新加载" onPress={() => void q.refetch()} />
    ) : (
      <Spinner />
    );
  return profile ? (
    <ProfileEditor uid={uid} data={q.data} />
  ) : (
    <Notifications uid={uid} data={q.data} />
  );
}
export function Settings({
  navigation,
  route,
}: StackScreenProps<Routes, "Settings">) {
  const section = route.params?.section;
  const { c, dark } = useUI(),
    insets = useSafeAreaInsets(),
    cache = useQueryClient();
  const uid = useAuthStore((s) => s.session?.userId);
  async function open(next: keyof typeof titles) {
    if (next === "general" || (await guard()))
      navigation.push("Settings", { section: next });
  }
  function signOut() {
    logout();
    cache.removeQueries({
      predicate: (q) =>
        [
          "chat-image",
          "chat",
          "chats",
          "unread",
          "messages",
          "saved",
          "settings",
          "store-favorites",
          "person",
        ].includes(String(q.queryKey[0])),
    });
    void cache.resetQueries();
    navigation.popToTop();
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: dark ? c.page : "#F6F6F6" }}
    >
      <View
        style={{ height: 54, justifyContent: "center", alignItems: "center" }}
      >
        <Tap
          accessibilityLabel="返回"
          onPress={() => navigation.goBack()}
          style={{ position: "absolute", left: 4, padding: 12 }}
        >
          <ChevronLeft size={24} color={c.ink} />
        </Tap>
        <Label size={18} bold>
          {section ? titles[section] : "设置"}
        </Label>
      </View>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: 13,
          paddingTop: 6,
          paddingBottom: insets.bottom + 24,
          gap: 10,
        }}
      >
        {!section ? (
          <>
            <Group>
              <Row name={titles.profile} onPress={() => void open("profile")} />
            </Group>
            <Group>
              <Row
                name={titles.notifications}
                onPress={() => void open("notifications")}
              />
              <Row
                divider
                name={titles.general}
                onPress={() => void open("general")}
              />
            </Group>
            <Group>
              <Tap
                style={{
                  minHeight: 54,
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onPress={uid ? signOut : () => void guard()}
              >
                <Label size={16} color={uid ? "#E95336" : c.ink}>
                  {uid ? "退出登录" : "登录 / 注册"}
                </Label>
              </Tap>
            </Group>
          </>
        ) : section === "general" ? (
          <General />
        ) : uid ? (
          <AccountPanel key={uid} uid={uid} profile={section === "profile"} />
        ) : (
          <Button label="登录 / 注册" onPress={() => void guard()} />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
