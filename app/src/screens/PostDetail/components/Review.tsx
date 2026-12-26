import Animated from "react-native-reanimated";
import { Linking, Alert } from "react-native";
import React, { useState } from "react";
import { View } from "react-native";
import { Carousel } from "react-native-reanimated-carousel";
import { useVideoPlayer, VideoView } from "expo-video";
import { Tap, Button, Photo, Icon, Label } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import type { Card, Detail } from "@yellow-trip/contract/schemas";

function Stars({ value }: { value: number }) {
  const { c } = useUI();
  return (
    <View
      className="flex-row items-center gap-0.5"
      accessibilityLabel={value.toFixed(1) + " 星"}
    >
      {Array.from({ length: 5 }, (_, i) => (
        <View
          key={i}
          style={{
            width: 15,
            height: 15,
            overflow: "hidden",
            borderRadius: 3,
            backgroundColor: c.line,
          }}
        >
          <View
            style={{
              width: 15 * Math.min(1, Math.max(0, value - i)),
              height: 15,
              backgroundColor: "#FF713B",
            }}
          />
          <Label
            color="white"
            size={11}
            style={{
              position: "absolute",
              textAlign: "center",
              width: 15,
              lineHeight: 15,
            }}
          >
            ★
          </Label>
        </View>
      ))}
      <Label color="#ED632E" size={13} bold>
        {" "}
        {value.toFixed(1)}
      </Label>
    </View>
  );
}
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
  openRelated,
  sort,
  changeSort,
  mediaStyle,
}: {
  p: Detail;
  openRelated: (item: Card) => void;
  sort: string;
  changeSort: () => void;
  mediaStyle: { opacity: number };
}) {
  const { width, c, size } = useUI(),
    [index, setIndex] = useState(0);
  const blocks = p?.blocks;
  const firstText = blocks?.findIndex((b) => b.type === "text") ?? -1;
  const inline = firstText > 0 ? blocks?.slice(firstText) : undefined;
  const media = inline ? p.media.slice(0, firstText) : p.media,
    m = p.merchant;
  function openMap() {
    const fallback =
      "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(
        [m?.name, m?.address, p.placeName, p.publishRegion]
          .filter(Boolean)
          .join(" "),
      );
    void Linking.openURL(p.googleMapsUrl || fallback)
      .catch(() => Linking.openURL(fallback))
      .catch(() => Alert.alert("暂时无法打开地图"));
  }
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
        {(p.placeName || m || p.googleMapsUrl) && (
          <Tap
            onPress={openMap}
            accessibilityLabel="在 Google 地图中查看位置"
            className="self-start flex-row items-center gap-1 rounded-full px-3 py-1"
            style={{ backgroundColor: c.soft, maxWidth: "100%" }}
          >
            <Icon name="pin" size={14} />
            <Label lines={1} style={{ flexShrink: 1 }} size={13}>
              {m?.name || p.placeName || "Google 地图"}
              {m?.rating != null ? " · " + m.rating.toFixed(1) + " 星" : ""}
            </Label>
          </Tap>
        )}
        <Label size={20} bold>
          {p.title}
        </Label>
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
          {p.authorRating != null && (
            <View className="flex-row flex-wrap items-center gap-2">
              <Label muted>TA 的评价</Label>
              <Label bold color="#EC632D">
                {p.authorRating >= 4.5
                  ? "超预期"
                  : p.authorRating >= 4
                    ? "推荐"
                    : p.authorRating >= 3
                      ? "还不错"
                      : "体验一般"}
              </Label>
              <Stars value={p.authorRating} />
            </View>
          )}
          {m && (
            <Tap
              accessibilityLabel={"在 Google 地图中打开 " + m.name}
              onPress={openMap}
              className="rounded-xl gap-3 p-3"
              style={{ backgroundColor: c.soft }}
            >
              <View className="flex-row items-center gap-3">
                <View
                  className="rounded-lg overflow-hidden"
                  style={{ width: size(62), height: size(62) }}
                >
                  <Photo uri={m.image.url} />
                </View>
                <View className="flex-1 gap-1">
                  <View className="flex-row items-center gap-1">
                    <Label lines={1} style={{ flexShrink: 1 }} bold size={16}>
                      {m.name}
                    </Label>
                    {m.distanceM !== null && (
                      <Label size={12} muted>
                        {" "}
                        ·{" "}
                        {m.distanceM < 1000
                          ? m.distanceM + " m"
                          : (m.distanceM / 1000).toFixed(1) + " km"}
                      </Label>
                    )}
                  </View>
                  <View className="flex-row flex-wrap items-center gap-1">
                    {m.rating !== null ? (
                      <Stars value={m.rating} />
                    ) : (
                      <Label muted size={12}>
                        暂无评分
                      </Label>
                    )}
                    <Label muted size={12}>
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
                </View>
                <Icon name="next" size={16} color={c.sub} />
              </View>
              <View
                className="flex-row items-center gap-1"
                style={{
                  borderTopWidth: 1,
                  borderColor: c.line,
                  paddingTop: 9,
                }}
              >
                <Icon name="pin" color={c.sub} size={15} />
                <Label lines={2} size={13} muted style={{ flex: 1 }}>
                  {m.address}
                </Label>
                <Label color={c.gold} size={12} bold>
                  Google 地图 ↗
                </Label>
              </View>
            </Tap>
          )}
          <Label muted size={12}>
            {p.publishedAt.slice(0, 10)} · 发布于{p.publishRegion}
          </Label>
        </>
        {!!p.related?.length && (
          <View
            className="gap-3"
            style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 14 }}
          >
            <Label bold size={17}>
              其他推荐
            </Label>
            {p.related.map((item) => (
              <Tap
                key={item.id}
                onPress={() => openRelated(item)}
                className="flex-row items-center gap-3"
              >
                <View
                  className="rounded-lg overflow-hidden"
                  style={{ width: size(60), height: size(60) }}
                >
                  <Photo uri={item.cover.url} />
                </View>
                <View className="flex-1 gap-1">
                  <Label bold lines={2}>
                    {item.title}
                  </Label>
                  <Label muted size={12} lines={1}>
                    {item.placeName} · {item.likeCount} 人喜欢
                  </Label>
                </View>
                <Icon name="next" color={c.sub} size={15} />
              </Tap>
            ))}
          </View>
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
