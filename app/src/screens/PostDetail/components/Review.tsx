import { usePrimeCover } from "../../../components/CoverPanel";
import { InlineVideo } from "./InlineVideo";
import type { VideoViewport } from "../hooks/useVideoViewport";
import { useTripNav } from "../../../navigation";
import { Skeleton } from "../../../components/Skeleton";
import Animated from "react-native-reanimated";
import { Linking, Alert } from "react-native";
import React, { useState } from "react";
import { View } from "react-native";
import { Carousel } from "react-native-reanimated-carousel";
import { useClip } from "../hooks/useClip";
import { VideoView } from "expo-video";
import { Tap, Button, Photo, Icon, Label } from "../../../components";
import { useTrip } from "../../../store";
import { useUI, yellow } from "../../../hooks/useUI";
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
            borderRadius: 5,
            backgroundColor: c.line,
          }}
        >
          <View
            style={{
              width: 15 * Math.min(1, Math.max(0, value - i)),
              height: 15,
              backgroundColor: yellow,
            }}
          />
          <Label
            color={i < value ? "#432C0C" : c.sub}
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
      <Label color={c.gold} size={13} bold>
        {" "}
        {value.toFixed(1)}
      </Label>
    </View>
  );
}
function Video({ url, active }: { url: string; active: boolean }) {
  const { player, firstFrame } = useClip(url, "PostDetail", undefined, active);
  React.useEffect(() => {
    if (!active) player.pause();
  }, [active, player]);
  return (
    <VideoView
      onFirstFrameRender={firstFrame}
      player={player}
      nativeControls
      style={{ width: "100%", height: "100%" }}
    />
  );
}
export function Review({
  videos,
  p,
  post,
  failed,
  openRelated,
  sort,
  changeSort,
  mediaStyle,
}: {
  videos: VideoViewport;
  p?: Detail;
  post: Card;
  failed: boolean;
  openRelated: (item: Card) => void;
  sort: string;
  changeSort: () => void;
  mediaStyle: { opacity: number };
}) {
  const prime = usePrimeCover();
  const nav = useTripNav();
  const city = useTrip((s) => s.city);
  const topics = p?.topics ?? post.topics ?? [];
  const { width, c, size } = useUI(),
    [index, setIndex] = useState(0);
  const blocks = p?.blocks;
  const firstText = blocks?.findIndex((b) => b.type === "text") ?? -1;
  const inline = firstText > 0 ? blocks?.slice(firstText) : undefined;
  const media = p ? (inline ? p.media.slice(0, firstText) : p.media) : [];
  const m = p?.merchant;
  const count = p ? media.length : (post.preview?.mediaCount ?? 1);
  const single = media[0];
  const intro = p
    ? (inline?.[0]?.value ?? p.body)
    : !failed
      ? post.preview?.intro
      : undefined;
  const line = size(26);
  function openMap() {
    if (!p) return;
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
      <Animated.View
        testID="review-cover"
        style={[{ width, height: width, overflow: "hidden" }, mediaStyle]}
      >
        {count <= 1 ? (
          single?.kind === "video" ? (
            <Video url={single.url} active />
          ) : (
            <Photo uri={single?.url ?? post.cover.url} />
          )
        ) : (
          <Carousel
            // Keep the decoded first slide mounted as the gallery fills in.
            data={p ? media : [post.cover]}
            loop={false}
            overscrollEnabled={false}
            itemSize={width}
            style={{ width, height: width }}
            onSnapToItem={setIndex}
            keyExtractor={(item, i) => (i === 0 ? "cover" : "media:" + item.id)}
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
        )}
        {count > 1 && (
          <View
            className="absolute top-3 right-3 rounded-full px-3 py-1"
            style={{ backgroundColor: "#281F18B8" }}
          >
            <Label color="white" size={12}>
              {Math.min(index + 1, count)}/{count}
            </Label>
          </View>
        )}
      </Animated.View>
      {count > 1 ? (
        <View
          className="self-center my-2 rounded-full"
          style={{
            height: 5,
            width: Math.min(width - 32, count * 12),
            overflow: "hidden",
            backgroundColor: c.line,
          }}
        >
          <View
            className="bg-brand rounded-full"
            style={{
              height: 5,
              width: Math.min(12, (width - 32) / count),
              left:
                Math.min(index, count - 1) * Math.min(12, (width - 32) / count),
            }}
          />
        </View>
      ) : (
        <View style={{ height: 12 }} />
      )}
      <View onLayout={videos.onBody} className="px-4 pt-1 pb-4 gap-3">
        {!!topics.length && (
          <View className="flex-row flex-wrap gap-2">
            {topics.map((t) => (
              <Tap
                key={t}
                accessibilityLabel={"查看话题 #" + t}
                onPress={() =>
                  nav.push("Topic", { topic: t, regionId: p?.regionId ?? city })
                }
                className="rounded-full px-3 py-1"
                style={{ backgroundColor: c.honey }}
              >
                <Label size={13} bold color={c.gold}>
                  #{t}
                </Label>
              </Tap>
            ))}
          </View>
        )}
        <Label variant="headline">{p?.title ?? post.title}</Label>
        {!!intro && <Label variant="body">{intro}</Label>}
        {!p && !failed && intro == null && (
          <View testID="review-intro" aria-hidden>
            {([100, 93, 98, 66] as const).map((w, i) => (
              <View key={i} style={{ height: line, justifyContent: "center" }}>
                <Skeleton style={{ height: size(15), width: `${w}%` }} />
              </View>
            ))}
          </View>
        )}
        {p && (
          <>
            {inline?.slice(1).map((block, i) =>
              block.type === "text" ? (
                <Label key={i} variant="body">
                  {block.value}
                </Label>
              ) : block.type === "video" ? (
                <InlineVideo
                  post={p}
                  key={i + block.value}
                  id={String(i)}
                  url={block.value}
                  videos={videos}
                  ratio={
                    block.width && block.height
                      ? block.width / block.height
                      : 16 / 9
                  }
                />
              ) : (
                <View
                  key={i}
                  style={{
                    width: "100%",
                    aspectRatio: (block.width ?? 800) / (block.height ?? 800),
                  }}
                >
                  <Photo uri={block.value} />
                </View>
              ),
            )}
            {p.authorRating != null && (
              <View className="flex-row flex-wrap items-center gap-2">
                <Label muted>TA 的评价</Label>
                <Label bold color={c.gold}>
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
              <View
                className="rounded-xl gap-3 p-3"
                style={{ backgroundColor: c.soft }}
              >
                <Tap
                  accessibilityLabel={"进入店铺 " + m.name}
                  onPress={() =>
                    nav.push("Shop", { shopId: m.id, cover: m.image.url })
                  }
                  className="flex-row items-center gap-3"
                >
                  <View
                    className="rounded-lg overflow-hidden"
                    style={{ width: size(62), height: size(62) }}
                  >
                    <Photo
                      uri={m.image.url}
                      onDisplay={() => prime(m.image.url)}
                    />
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
                </Tap>
                <Tap
                  onPress={openMap}
                  accessibilityLabel={"在 Google 地图中打开 " + m.name}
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
                </Tap>
              </View>
            )}
            {!m && p.googleMapsUrl && (
              <Tap className="self-start py-2" onPress={openMap}>
                <Label color={c.gold} bold>
                  Google 地图 ↗
                </Label>
              </Tap>
            )}
            <Label muted size={12}>
              {p.publishedAt.slice(0, 10)}
            </Label>
          </>
        )}
        {!!p?.related?.length && (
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
      {p && (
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
      )}
    </View>
  );
}
