import { TextInput } from "../components/TextInput";
import { Image } from "expo-image";
import { getCurrentVideoCacheSize, clearVideoCacheAsync } from "expo-video";
import NetInfo from "@react-native-community/netinfo";
import { confirmClear, useHistory, usePaused } from "../history";
import React, { useState } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Linking,
  Share,
} from "react-native";
import { PageHeader } from "../components/AccountUI";
import {
  ChevronRight,
  Check,
  UserRound,
  Bell,
  SlidersHorizontal,
  KeyRound,
  ShieldCheck,
  LockKeyhole,
  HardDrive,
  Wifi,
  FileText,
  Share2,
  MessageSquareText,
  Type,
  Sun,
  Moon,
  Smartphone,
  Video,
  Images,
  History,
  Trash2,
  Shield,
  Clock3,
  Fingerprint,
  LogOut,
  Image as Picture,
  type LucideIcon,
} from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { StackScreenProps } from "@react-navigation/stack";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import * as Picker from "expo-image-picker";
import type { AccountSettings } from "@yellow-trip/contract/schemas";
import { EmailForm } from "./Auth/components/EmailForm";
import { api, apiOrigin } from "../api/client";
import {
  closeAuth,
  guard,
  logout,
  updateNickname,
  useAuthStore,
} from "../auth/store";
import { TripSwitch } from "../components/TripSwitch";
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
  password: "修改密码",
  account: "账号与安全",
  privacy: "隐私管理",
  storage: "存储空间",
  network: "诊断网络",
  info: "个人信息收集清单",
  services: "第三方信息数据共享",
  feedback: "意见反馈",
};
const symbols: Record<keyof typeof titles, LucideIcon> = {
  profile: UserRound,
  notifications: Bell,
  general: SlidersHorizontal,
  password: KeyRound,
  account: ShieldCheck,
  privacy: LockKeyhole,
  storage: HardDrive,
  network: Wifi,
  info: FileText,
  services: Share2,
  feedback: MessageSquareText,
};
function Group({ children }: { children: React.ReactNode }) {
  const { c } = useUI();
  return (
    <View
      style={{
        backgroundColor: c.card,
        borderRadius: 16,
        paddingHorizontal: 16,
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
  hint,
  icon: Glyph,
  divider = false,
}: {
  icon?: LucideIcon;
  name: string;
  onPress?: () => void;
  children?: React.ReactNode;
  hint?: string;
  divider?: boolean;
}) {
  const { c } = useUI();
  const line = (
    <View
      style={{
        minHeight: 56,
        paddingVertical: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        borderTopWidth: divider ? StyleSheet.hairlineWidth : 0,
        borderColor: c.line,
      }}
    >
      {Glyph && <Glyph size={20} color={c.ink} strokeWidth={1.75} />}
      <View style={{ flex: 1, gap: 4 }}>
        <Label size={15} style={{ fontWeight: "500" }}>
          {name}
        </Label>
        {hint && (
          <Label size={13} muted style={{ lineHeight: 20 }}>
            {hint}
          </Label>
        )}
      </View>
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
function Privacy({ uid }: { uid: string }) {
  const [paused, pause] = usePaused(uid);
  const visits = useHistory(uid);
  return (
    <>
      <Group>
        <Row
          icon={History}
          name="记录最近浏览"
          hint="按账号保存在本机，最多保留 200 条。关闭后保留已有记录。"
        >
          <TripSwitch
            accessibilityLabel="记录最近浏览"
            value={!paused}
            onValueChange={(v) => pause(!v)}
          />
        </Row>
        <Row
          divider
          icon={Trash2}
          name="清空最近浏览"
          hint={visits.length + " 条记录"}
          onPress={() => confirmClear(uid)}
        />
      </Group>
      {Platform.OS !== "web" && (
        <Group>
          <Row
            icon={Shield}
            name="系统权限管理"
            hint="管理定位、通知和相册等权限"
            onPress={() =>
              void Linking.openSettings().catch(() =>
                Alert.alert("请在系统设置中管理权限"),
              )
            }
          />
        </Group>
      )}
    </>
  );
}
function Storage() {
  const [bytes, setBytes] = useState(() =>
    Platform.OS === "web" ? null : getCurrentVideoCacheSize(),
  );
  const clean = useMutation({
    mutationFn: async (video: boolean) => {
      if (video) {
        await clearVideoCacheAsync();
        setBytes(getCurrentVideoCacheSize());
      } else {
        const ok = await Promise.all([
          Image.clearMemoryCache(),
          Image.clearDiskCache(),
        ]);
        if (!ok.every(Boolean)) throw Error();
      }
    },
    onSuccess: () => Alert.alert("缓存已清理"),
    onError: (_, video) =>
      Alert.alert(
        "清理失败",
        video ? "请关闭视频播放页面后重试" : "当前设备暂时无法清理图片缓存",
      ),
  });
  return (
    <>
      <Group>
        <Row
          icon={Images}
          name="清理图片缓存"
          onPress={clean.isPending ? undefined : () => clean.mutate(false)}
        />
        {bytes !== null && (
          <Row
            divider
            icon={Video}
            name="清理视频缓存"
            hint={(bytes / 1048576).toFixed(1) + " MB"}
            onPress={clean.isPending ? undefined : () => clean.mutate(true)}
          />
        )}
      </Group>
      <Label size={13} muted>
        清理后将按需重新下载，不影响收藏和浏览记录。
      </Label>
      {clean.isPending && <Spinner />}
    </>
  );
}
function Network() {
  const q = useQuery({
    queryKey: ["diagnose"],
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) => {
      const net = await NetInfo.fetch();
      if (net.isConnected === false)
        throw Error("网络未连接，请检查 Wi-Fi 或移动数据");
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal.addEventListener("abort", abort);
      const timer = setTimeout(abort, 8000);
      try {
        const start = Date.now();
        const res = await fetch(apiOrigin + "/health", {
          signal: controller.signal,
          headers: { "Cache-Control": "no-cache" },
        });
        if (!res.ok || !(await res.json()).ok) throw Error();
        return { type: net.type, ms: Date.now() - start };
      } catch {
        throw Error("暂时无法连接服务，请切换网络后重试");
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abort);
      }
    },
  });
  return (
    <>
      <Group>
        {q.isFetching ? (
          <Row name="正在检测网络">
            <Spinner />
          </Row>
        ) : q.data && !q.error ? (
          <>
            <Row name="连接方式">
              <Label>{q.data.type.toUpperCase()}</Label>
            </Row>
            <Row divider name="服务连接正常">
              <Label>{q.data.ms} ms</Label>
            </Row>
          </>
        ) : (
          <Row name={q.error?.message ?? "检测失败"} />
        )}
      </Group>
      <Button
        label="重新诊断"
        disabled={q.isFetching}
        onPress={() => void q.refetch()}
      />
    </>
  );
}
function Feedback() {
  const [value, set] = useState("");
  const { c } = useUI();
  return (
    <>
      <Group>
        <TextInput
          accessibilityLabel="意见反馈"
          multiline
          maxLength={500}
          placeholder="请描述遇到的问题或建议"
          placeholderTextColor={c.sub}
          value={value}
          onChangeText={set}
          style={{
            minHeight: 150,
            textAlignVertical: "top",
            color: c.ink,
            fontSize: 16,
            paddingVertical: 15,
          }}
        />
        <Label
          size={12}
          muted
          style={{ textAlign: "right", paddingBottom: 12 }}
        >
          {value.length} / 500
        </Label>
      </Group>
      <Label size={13} muted>
        通过系统分享选择接收人，请勿填写密码或验证码。
      </Label>
      <Button
        label="分享反馈"
        disabled={!value.trim()}
        onPress={() =>
          void Share.share({
            message: "Yellow Trip 意见反馈\n" + value.trim(),
          }).catch(() => Alert.alert("暂时无法打开分享"))
        }
      />
    </>
  );
}
function General() {
  const { c } = useUI();
  const { theme, setTheme, stableVideo, setStableVideo } = useTrip();
  return (
    <>
      <Label muted size={13} style={{ paddingLeft: 4 }}>
        外观
      </Label>
      <Group>
        {(["system", "light", "dark"] as const).map((mode, i) => (
          <Row
            icon={[Smartphone, Sun, Moon][i]}
            key={mode}
            name={["跟随系统", "浅色", "深色"][i]}
            divider={i > 0}
            onPress={() => setTheme(mode)}
          >
            <Check color={theme === mode ? c.ink : "transparent"} size={20} />
          </Row>
        ))}
      </Group>
      {Platform.OS === "android" && (
        <Group>
          <Row
            icon={Video}
            name="视频兼容模式"
            hint="画面局部放大时开启，固定清晰度播放"
          >
            <TripSwitch
              accessibilityLabel="视频兼容模式"
              value={stableVideo}
              onValueChange={setStableVideo}
            />
          </Row>
        </Group>
      )}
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
      <Tap
        accessibilityLabel="更换头像"
        accessibilityHint="从相册选择一张图片"
        disabled={save.isPending}
        onPress={pick}
        style={{ alignSelf: "center", marginVertical: 10, borderRadius: 44 }}
      >
        <Portrait uri={photo?.uri ?? data.avatarUrl} name={name} size={88} />
      </Tap>
      <Group>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            minHeight: 56,
            gap: 16,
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
      <Label muted size={12} style={{ paddingHorizontal: 4 }}>
        点击头像从相册选择图片，昵称最多 20 个字符。
      </Label>
      {save.error && <Label color={c.danger}>{save.error.message}</Label>}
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
  const { c } = useUI();
  const cache = useQueryClient();
  const toggle = useMutation({
    mutationFn: api.commentNotifications,
    onSuccess: (_, active) =>
      cache.setQueryData<Data>(
        ["settings", uid],
        (old) => old && { ...old, commentNotifications: active },
      ),
  });
  const enabled = toggle.isPending
    ? toggle.variables
    : data.commentNotifications;
  return (
    <>
      <Group>
        <Row icon={Bell} name="评论通知">
          <TripSwitch
            accessibilityLabel="评论通知"
            value={enabled}
            disabled={toggle.isPending}
            onValueChange={(v) => toggle.mutate(v)}
          />
        </Row>
      </Group>
      <Label muted size={13} style={{ paddingHorizontal: 4 }}>
        关闭后，不再接收新评论、回复和评论中 @ 你的提醒。已有消息不受影响。
      </Label>
      {toggle.error && <Label color={c.danger}>{toggle.error.message}</Label>}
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
  const { c } = useUI(),
    insets = useSafeAreaInsets(),
    cache = useQueryClient();
  const session = useAuthStore((s) => s.session);
  const account = useQuery({
    queryKey: ["settings", "password", session?.userId],
    queryFn: api.passwordAccount,
    enabled:
      !!session &&
      !session.googleLogin &&
      (section === "account" || section === "password"),
    retry: false,
  });
  const [changing, setChanging] = useState(false);
  const uid = session?.userId;
  const { large, setLarge } = useTrip();
  const link = (key: keyof typeof titles, divider = false) => (
    <Row
      icon={symbols[key]}
      name={titles[key]}
      divider={divider}
      onPress={() => void open(key)}
    />
  );
  const exit = () =>
    Alert.alert("确认退出登录？", "下次使用账号功能时需要重新登录。", [
      { text: "取消" },
      { text: "退出登录", style: "destructive", onPress: signOut },
    ]);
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
      style={{ flex: 1, backgroundColor: c.feed }}
    >
      <PageHeader
        disabled={changing}
        title={section ? titles[section] : "设置"}
      />
      {section === "password" && session && !session.googleLogin ? (
        <View style={{ flex: 1, paddingHorizontal: 20 }}>
          {account.data?.email ? (
            <EmailForm
              email={account.data.email}
              setBusy={setChanging}
              done={(result) => {
                if (
                  "ticket" in result ||
                  result.userId !== useAuthStore.getState().session?.userId
                )
                  return;
                closeAuth(result);
                if (navigation.isFocused()) navigation.goBack();
                Alert.alert("密码已修改", "下次可使用邮箱和新密码登录。");
              }}
            />
          ) : account.isPending ? (
            <Spinner />
          ) : (
            <Button label="重新加载" onPress={() => void account.refetch()} />
          )}
        </View>
      ) : (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            paddingHorizontal: 18,
            paddingTop: 16,
            paddingBottom: insets.bottom + 24,
            gap: 14,
          }}
        >
          {!section ? (
            <>
              <Group>
                {link("profile")}
                {link("account", true)}
              </Group>
              <Group>
                {link("notifications")}
                {link("privacy", true)}
                {link("general", true)}
              </Group>
              <Group>
                <Row icon={Type} name="长辈版" hint="放大主要文字，看得更清楚">
                  <Label muted size={13}>
                    {large ? "已开启" : "未开启"}
                  </Label>
                  <TripSwitch
                    accessibilityLabel="长辈版"
                    value={large}
                    onValueChange={setLarge}
                  />
                </Row>
              </Group>
              <Group>
                {Platform.OS !== "web" && link("storage")}
                {link("network", Platform.OS !== "web")}
              </Group>
              <Group>
                {link("info")}
                {link("services", true)}
                {Platform.OS !== "web" && link("feedback", true)}
              </Group>
              <Group>
                <Tap
                  style={{
                    minHeight: 54,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={uid ? exit : () => void guard()}
                >
                  <Label size={16} color={uid ? c.danger : c.ink}>
                    {uid ? "退出登录" : "登录 / 注册"}
                  </Label>
                </Tap>
              </Group>
            </>
          ) : section === "general" ? (
            <General />
          ) : section === "account" && session ? (
            <Group>
              <Row icon={UserRound} name="当前账号" hint={session.nickname} />
              <Row
                icon={Fingerprint}
                name="用户 ID"
                divider
                hint={session.userId}
              />
              <Row
                icon={Clock3}
                name="本次登录有效期至"
                divider
                hint={new Date(session.expiresAt).toLocaleString()}
              />
              {!session.googleLogin &&
                (account.isError ? (
                  <Row
                    name="重新加载密码设置"
                    divider
                    onPress={() => void account.refetch()}
                  />
                ) : account.data?.email ? (
                  link("password", true)
                ) : null)}
              <Row icon={LogOut} name="退出当前账号" divider onPress={exit} />
            </Group>
          ) : section === "privacy" && uid ? (
            <Privacy uid={uid} />
          ) : section === "storage" ? (
            <Storage />
          ) : section === "network" ? (
            <Network />
          ) : section === "feedback" ? (
            <Feedback />
          ) : section === "info" ? (
            <Group>
              <Row
                name="账号资料"
                hint="登录标识、昵称和头像用于登录和展示个人主页。"
              />
              <Row
                divider
                name="位置"
                hint="获得定位权限后，使用位置推荐附近内容并估算距离。"
              />
              <Row
                divider
                name="互动与浏览"
                hint="收藏、点赞、评论及消息用于互动和同步。最近浏览列表保存在本机，可在隐私管理中清空。"
              />
              <Row
                divider
                icon={Picture}
                name="图片"
                hint="选择的照片用于头像、评论和消息等功能。"
              />
            </Group>
          ) : section === "services" ? (
            <Group>
              <Row name="Sentry" hint="启用监控时，用于上报错误和性能信息。" />
              <Row
                divider
                name="Firebase Cloud Messaging"
                hint="用于消息推送，涉及设备推送标识。"
              />
              <Row
                divider
                name="Revopush"
                hint="使用应用版本及更新状态检查和下载热更新。"
              />
            </Group>
          ) : uid ? (
            <AccountPanel key={uid} uid={uid} profile={section === "profile"} />
          ) : (
            <Button label="登录 / 注册" onPress={() => void guard()} />
          )}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}
