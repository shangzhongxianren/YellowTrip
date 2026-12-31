import { Inbox } from "../../Inbox";
import { useThreads } from "../../Chat";
import { Mine } from "../../Mine";
import { useAuthStore } from "../../../auth/store";
import React from "react";
import { Flag } from "lucide-react-native";
import { View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import { useQuery } from "@tanstack/react-query";
import { Icon, Label, Tap, red, yellow } from "../../../components";
import { unreadTotal } from "../../../api/inbox";
import { api } from "../../../api/client";
import { useUI } from "../../../hooks/useUI";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const tabs = ["首页", "团游", "消息", "我的"] as const;
export function BottomTabs({
  active,
  onChange,
}: {
  active: number;
  onChange: (v: number) => void;
}) {
  const { c, width, fontScale } = useUI(),
    insets = useSafeAreaInsets();
  const session = useAuthStore((s) => s.session);
  const { data } = useQuery({
    queryKey: ["unread", session?.userId],
    queryFn: api.unread,
    enabled: !!session,
  });
  const threads = useThreads(15000);
  const count = session
    ? unreadTotal(data?.unreadCount ?? 0, threads.data?.threads)
    : 0;
  const h = 36 + Math.ceil(18 * fontScale);
  return (
    <View
      style={{
        backgroundColor: c.card,
        boxShadow: c.lift,
        borderTopWidth: 1,
        borderColor: c.line,
        height: h + insets.bottom + 1,
        paddingBottom: insets.bottom,
      }}
    >
      <LegendList
        horizontal
        scrollEnabled={false}
        data={tabs.slice()}
        estimatedItemSize={width / tabs.length}
        keyExtractor={(x) => x}
        extraData={{ active, count }}
        renderItem={({ item, index }) => {
          const i = [0, 3, 1, 2][index];
          return (
            <Tap
              accessibilityState={{ selected: i === active }}
              onPress={() => onChange(i)}
              className="items-center justify-center"
              style={{ width: width / tabs.length, height: h }}
            >
              <View>
                {i === active && (
                  <View
                    pointerEvents="none"
                    style={{
                      position: "absolute",
                      left: -11,
                      right: -11,
                      top: -2,
                      bottom: -2,
                      borderRadius: 16,
                      backgroundColor: c.honey,
                    }}
                  />
                )}
                <View>
                  {i === 3 ? (
                    <Flag
                      size={23}
                      color={i === active ? c.ink : c.sub}
                      fill={i === active ? yellow : "none"}
                    />
                  ) : (
                    <Icon
                      name={(["home", "message", "user"] as const)[i]}
                      size={23}
                      color={i === active ? c.ink : c.sub}
                      fill={i === active ? yellow : "none"}
                    />
                  )}
                </View>
                {i === 1 && count > 0 && (
                  <View
                    className="absolute rounded-full px-1 items-center"
                    style={{
                      backgroundColor: red,
                      minWidth: 17,
                      top: -5,
                      left: 16,
                    }}
                  >
                    <Label size={11} color="white" bold>
                      {count > 99 ? "99+" : count}
                    </Label>
                  </View>
                )}
              </View>
              <Label bold={i === active} muted={i !== active} size={12}>
                {item}
              </Label>
            </Tap>
          );
        }}
      />
    </View>
  );
}
export function Secondary({
  tab,
  onMessages,
}: {
  tab: number;
  onMessages: () => void;
}) {
  const session = useAuthStore((s) => s.session);
  if (!session) return null;
  if (tab === 1) return <Inbox key={session.userId} uid={session.userId} />;
  return (
    <Mine key={session.userId} session={session} onMessages={onMessages} />
  );
}
