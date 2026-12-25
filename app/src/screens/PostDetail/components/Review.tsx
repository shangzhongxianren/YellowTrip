import Animated from "react-native-reanimated";
import { Linking } from "react-native";
import React, { useState } from "react";
import { View } from "react-native";
import { Carousel } from "react-native-reanimated-carousel";
import { useVideoPlayer, VideoView } from "expo-video";
import { Button, Photo, Icon, Label } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import type { Card, Detail } from "@yellow-trip/contract/schemas";

function Video({ url, active }: { url: string; active: boolean }) {
  const player = useVideoPlayer(url);
  React.useEffect(() => {
    if (!active) player.pause();
  }, [active, player]);
  return (
    <VideoView
      player={player}
      nativeControls
      style={{ width: "100%", height: "100%" }}
    />
  );
}
export function Review({
  p,
  card,
  sort,
  changeSort,
  mediaStyle,
}: {
  p?: Detail;
  card: Card;
  sort: string;
  changeSort: () => void;
  mediaStyle: { opacity: number };
}) {
  const { width, c, size } = useUI(),
    [index, setIndex] = useState(0);
  const blocks = p?.blocks;
  const firstText = blocks?.findIndex((b) => b.type === "text") ?? -1;
  const inline = firstText > 0 ? blocks?.slice(firstText) : undefined;
  const media = (inline ? p?.media.slice(0, firstText) : p?.media) ?? [
      card.cover,
    ],
    m = p?.merchant;
  return (
    <View>
      <Animated.View style={[{ height: width }, mediaStyle]}>
        <Carousel
          data={media}
          loop={false}
          itemSize={width}
          style={{ width, height: width }}
          onSnapToItem={setIndex}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index: i }) => (
            <View style={{ width, height: width }}>
              {item.kind === "image" ? (
                <Photo uri={item.url} />
              ) : (
                <Video url={item.url} active={index === i} />
              )}
            </View>
          )}
        />
        <View
          className="absolute top-3 right-3 rounded-full px-3 py-1"
          style={{ backgroundColor: "#0008" }}
        >
          <Label color="white" size={12}>
            {index + 1}/{media.length}
          </Label>
        </View>
      </Animated.View>
      <View
        className="self-center my-2 rounded-full"
        style={{ height: 5, width: media.length * 12, backgroundColor: c.line }}
      >
        <View
          className="bg-brand rounded-full"
          style={{ height: 5, width: 12, left: index * 12 }}
        />
      </View>
      <View className="px-4 pt-1 pb-4 gap-3">
        <Label size={20} bold>
          {p?.title ?? card.title}
        </Label>
        {p && (
          <>
            {inline ? (
              inline.map((block, i) =>
                block.type === "text" ? (
                  <Label key={i} size={16} style={{ lineHeight: size(26) }}>
                    {block.value}
                  </Label>
                ) : (
                  <View
                    key={i}
                    style={{
                      width: "100%",
                      aspectRatio: (block.width ?? 800) / (block.height ?? 800),
                    }}
                  >
                    {block.type === "image" ? (
                      <Photo uri={block.value} />
                    ) : (
                      <Video active url={block.value} />
                    )}
                  </View>
                ),
              )
            ) : (
              <Label size={16} style={{ lineHeight: size(26) }}>
                {p.body}
              </Label>
            )}
            {p.placeName && (
              <Label muted>
                {p.placeName}
                {p.distanceM === null
                  ? ""
                  : " · " +
                    (p.distanceM < 1000
                      ? p.distanceM + " m"
                      : (p.distanceM / 1000).toFixed(1) + " km")}
              </Label>
            )}
            {p.googleMapsUrl && (
              <Button
                variant="secondary"
                label="在 Google 地图中查看"
                onPress={() => void Linking.openURL(p.googleMapsUrl!)}
              />
            )}
            {!!p.authorRating && (
              <View className="flex-row items-center gap-2">
                <Label muted>作者评分</Label>
                <Label color="#FFAD0A" size={18}>
                  {"★".repeat(Math.round(p.authorRating))}
                </Label>
                <Label bold color={c.gold}>
                  {p.authorRating >= 4 ? "很推荐" : p.authorRating + " 分"}
                </Label>
              </View>
            )}
            {m && (
              <View
                className="rounded-xl gap-2 p-3"
                style={{ backgroundColor: c.soft }}
              >
                <View className="flex-row items-center gap-2">
                  <View
                    className="rounded-lg overflow-hidden"
                    style={{ width: size(54), height: size(54) }}
                  >
                    <Photo uri={m.image.url} />
                  </View>
                  <View className="flex-1 gap-1">
                    <View className="flex-row flex-wrap items-center gap-1">
                      <Label bold size={15}>
                        {m.name}
                      </Label>
                      {m.rating !== null && (
                        <Label color={c.gold} bold>
                          ★ {m.rating}
                        </Label>
                      )}
                    </View>
                    <Label muted size={13}>
                      {m.category}
                      {m.pricePerPerson
                        ? " · 人均 " +
                          new Intl.NumberFormat("zh-CN", {
                            style: "currency",
                            currency: m.pricePerPerson.currency,
                            maximumFractionDigits: 2,
                            minimumFractionDigits: 0,
                          }).format(m.pricePerPerson.amountMinor / 100)
                        : ""}
                    </Label>
                  </View>
                  {m.distanceM !== null && (
                    <Label size={12} muted>
                      {m.distanceM < 1000
                        ? m.distanceM + " m"
                        : m.distanceM / 1000 + " km"}
                    </Label>
                  )}
                </View>
                <View className="flex-row gap-1 items-center">
                  <Icon name="pin" size={14} color={c.sub} />
                  <Label muted size={13} style={{ flex: 1 }}>
                    {m.address}
                  </Label>
                </View>
              </View>
            )}
            <Label muted size={12}>
              {p.publishedAt.slice(0, 10)} · 发布于{p.publishRegion}
            </Label>
          </>
        )}
      </View>
      <View
        className="flex-row justify-between items-center px-4 py-2"
        style={{ borderTopWidth: 8, borderColor: c.page }}
      >
        <Label bold size={18}>
          评论 {p?.commentCount}
        </Label>
        <Button
          label={sort === "hot" ? "按热度" : "按时间"}
          variant="text"
          size="sm"
          onPress={changeSort}
        />
      </View>
    </View>
  );
}
