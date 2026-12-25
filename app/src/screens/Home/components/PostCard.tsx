import { guard } from "../../../auth/store";
import React from "react";
import { View } from "react-native";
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
export default function PostCard({
  post: p,
  single = false,
  fill = false,
}: {
  post: Card;
  single?: boolean;
  fill?: boolean;
}) {
  const { c } = useUI(),
    open = useOpenPost(),
    like = useReaction(p.id, "like");
  const ratio = single ? 1 : p.cover.height / p.cover.width;
  const [renderedRatio, setRenderedRatio] = React.useState(ratio);
  const grow = fill ? { flexGrow: 1 } : undefined;
  const key = coverKey(p) + ":" + React.useId();
  const distance =
    p.distanceM === null
      ? ""
      : p.distanceM < 1000
        ? p.distanceM + "m"
        : p.distanceM / 1000 + "km";
  return (
    <View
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
          {p.placeName && (
            <View
              className="absolute bottom-2 left-2 flex-row items-center rounded-full px-2 py-1 gap-1"
              style={{ backgroundColor: "#0009", maxWidth: "92%" }}
            >
              <Icon name="pin" color="#fff" size={12} />
              <Label color="#fff" lines={1} style={{ flexShrink: 1 }} size={11}>
                {p.placeName} · {distance}
              </Label>
            </View>
          )}
        </View>
        <Label
          bold
          size={15}
          lines={2}
          style={{ marginHorizontal: 9, marginTop: 6 }}
        >
          {p.title}
        </Label>
      </Tap>
      <View className="flex-row gap-1 items-center px-2">
        <Avatar size={20} uri={p.author.avatarUrl} />
        <Label size={12} muted lines={1} style={{ flex: 1 }}>
          {p.author.nickname}
        </Label>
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
