import { useTripNav } from "../../../navigation";
import { guard } from "../../../auth/store";
import React from "react";
import { Play } from "lucide-react-native";
import { api } from "../../../api/client";
import { useFocusEffect } from "@react-navigation/native";
import { View, Dimensions, AppState } from "react-native";
import {
  Avatar,
  Icon,
  IconButton,
  Label,
  Photo,
  Tap,
} from "../../../components";
import { useUI } from "../../../hooks/useUI";
import { useReaction } from "../../../queries/useReaction";
import { coverKey, sourceViews, useOpenPost } from "../../../navigation";
import type { Card } from "@yellow-trip/contract/schemas";
export default React.memo(PostCard);
function PostCard({
  post: p,
  visible = false,
  single = false,
  fill = false,
}: {
  post: Card;
  visible?: boolean;
  single?: boolean;
  fill?: boolean;
}) {
  const nav = useTripNav();
  const { c } = useUI(),
    open = useOpenPost(),
    like = useReaction(p.id, "like");
  const ratio = single ? 1 : p.cover.height / p.cover.width;
  const [renderedRatio, setRenderedRatio] = React.useState(ratio);
  const grow = fill ? { flexGrow: 1 } : undefined;
  const key = coverKey(p) + ":" + React.useId();
  const ref = React.useRef<View>(null);
  useFocusEffect(
    React.useCallback(() => {
      const proof = p.impressionId;
      if (!visible || !proof) return;
      let start = 0,
        done = false;
      const timer = setInterval(
        () =>
          ref.current?.measureInWindow((x, y, w, h) => {
            if (done) return;
            const size = Dimensions.get("window");
            const area =
              Math.max(0, Math.min(size.width, x + w) - Math.max(0, x)) *
              Math.max(0, Math.min(size.height - 60, y + h) - Math.max(90, y));
            if (
              !w ||
              !h ||
              area < w * h * 0.5 ||
              AppState.currentState !== "active"
            ) {
              start = 0;
              return;
            }
            if (!start) start = Date.now();
            if (Date.now() - start >= 1000) {
              done = true;
              clearInterval(timer);
              void api.impression(p.id, proof).catch(() => {});
            }
          }),
        200,
      );
      return () => {
        done = true;
        clearInterval(timer);
      };
    }, [visible, p.id, p.impressionId]),
  );
  const distance =
    p.distanceM === null
      ? ""
      : p.distanceM < 1000
        ? p.distanceM + "m"
        : p.distanceM / 1000 + "km";
  return (
    <View
      ref={ref}
      collapsable={false}
      className="rounded-xl overflow-hidden"
      style={{ backgroundColor: c.card, ...grow }}
    >
      <Tap
        style={grow}
        onPress={() => open(p, key)}
        accessibilityLabel={p.placeName ?? p.title}
      >
        {single && (
          <View className="flex-row p-3 gap-2 items-center">
            <Avatar uri={p.author.avatarUrl} />
            <Label bold>{p.author.nickname}</Label>
          </View>
        )}
        <View
          collapsable={false}
          ref={(node) => {
            if (node) sourceViews.set(key, node);
            else sourceViews.delete(key);
          }}
          onLayout={
            fill
              ? ({ nativeEvent: { layout } }) => {
                  if (layout.width > 0)
                    setRenderedRatio(layout.height / layout.width);
                }
              : undefined
          }
          style={{
            ...grow,
            overflow: "hidden",
            borderRadius: 9,
          }}
        >
          <View style={{ aspectRatio: 1 / ratio, width: "100%" }} />
          <View className="absolute inset-0">
            <Photo uri={p.cover.url} ratio={fill ? renderedRatio : ratio} />
          </View>
          {p.video && (
            <View
              pointerEvents="none"
              className="absolute top-2 right-2 rounded-full p-1.5"
              style={{ backgroundColor: "#0008" }}
            >
              <Play size={13} fill="white" color="white" />
            </View>
          )}
          {p.placeName && (
            <View
              className="absolute bottom-2 left-2 flex-row items-center rounded-full px-2 py-1 gap-1"
              style={{ backgroundColor: "#0009", maxWidth: "92%" }}
            >
              <Icon name="pin" color="#fff" size={12} />
              <Label color="#fff" lines={1} style={{ flexShrink: 1 }} size={11}>
                {p.promoted ? "推广 · " : ""}
                {p.placeName}
                {distance ? " · " + distance : ""}
              </Label>
            </View>
          )}
        </View>
        <Label
          variant="card"
          lines={2}
          style={{ marginHorizontal: 9, marginTop: 6 }}
        >
          {p.title}
        </Label>
      </Tap>
      <View className="flex-row gap-1 items-center px-2">
        <Tap
          className="flex-row gap-1 items-center flex-1"
          onPress={() => nav.push("Person", { userId: p.author.id })}
        >
          <Avatar size={20} uri={p.author.avatarUrl} />
          <Label size={12} muted lines={1} style={{ flex: 1 }}>
            {p.author.nickname}
          </Label>
        </Tap>
        <IconButton
          icon="heart"
          size="sm"
          accessibilityLabel={"喜欢" + p.placeName}
          selected={p.viewer.liked}
          loading={like.isPending}
          onPress={async () => {
            if (await guard()) like.mutate(!p.viewer.liked);
          }}
          caption={String(p.likeCount)}
        />
      </View>
    </View>
  );
}
