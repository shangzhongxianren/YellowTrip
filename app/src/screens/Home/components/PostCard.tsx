import { feedCard } from "../helpers/layout";
import { useTripNav } from "../../../navigation";
import { guard } from "../../../auth/store";
import React from "react";
import { clock } from "../../../videoTime";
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
import { useLike, optimisticLike } from "../../../queries/useReaction";
import { coverKey, sourceViews, useOpenPost } from "../../../navigation";
import type { Card } from "@yellow-trip/contract/schemas";
export function CardTitle({ title }: { title: string }) {
  return (
    <Label variant="card" lines={2} style={feedCard.titleInset}>
      {title}
    </Label>
  );
}

export default React.memo(PostCard);
function PostCard({
  post: p,
  visible = false,
  single = false,
}: {
  post: Card;
  visible?: boolean;
  single?: boolean;
}) {
  const nav = useTripNav();
  const { c } = useUI(),
    open = useOpenPost(),
    like = useLike(p.id);
  const reaction = optimisticLike(p, like.active);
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
      className="overflow-hidden"
      style={{
        backgroundColor: c.card,
        borderRadius: feedCard.radius,
        boxShadow: c.shadow,
      }}
    >
      <Tap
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
          style={{
            width: "100%",
            aspectRatio: 1,
            overflow: "hidden",
            borderRadius: feedCard.coverRadius,
          }}
        >
          <Photo uri={p.cover.url} />
          {p.video && p.preview?.durationMs != null && (
            <View
              pointerEvents="none"
              className="absolute top-2 right-2 rounded-full px-2 py-1"
              style={{ backgroundColor: "#281E17BA" }}
            >
              <Label
                size={11}
                color="#fff"
                style={{ fontWeight: "600", fontVariant: ["tabular-nums"] }}
              >
                {clock(p.preview.durationMs / 1000)}
              </Label>
            </View>
          )}
          {(p.placeName || p.locationLabel || p.promoted) && (
            <View
              className="absolute bottom-2 left-2 flex-row items-center rounded-full px-2 py-1 gap-1"
              style={{ backgroundColor: "#281E17BA", maxWidth: "92%" }}
            >
              <Icon name="pin" color="#fff" size={12} />
              <Label color="#fff" lines={1} style={{ flexShrink: 1 }} size={11}>
                {p.promoted ? "推广 · " : ""}
                {p.locationLabel ?? p.placeName}
                {distance ? " · " + distance : ""}
              </Label>
            </View>
          )}
        </View>
        <CardTitle title={p.title} />
      </Tap>
      <View
        className="flex-row gap-1 items-center px-3"
        style={{ minHeight: feedCard.footerHeight }}
      >
        <Tap
          className="flex-row gap-1 items-center flex-1"
          onPress={() => nav.push("Person", { userId: p.author.id })}
        >
          <Avatar size={23} uri={p.author.avatarUrl} />
          <Label variant="meta" muted lines={1} style={{ flex: 1 }}>
            {p.author.nickname}
          </Label>
        </Tap>
        <IconButton
          icon="heart"
          size="sm"
          accessibilityLabel={"喜欢" + p.placeName}
          selected={reaction.viewer.liked}
          onPress={async () => {
            if (await guard()) like.mutate(!reaction.viewer.liked);
          }}
          caption={String(reaction.likeCount)}
        />
      </View>
    </View>
  );
}
