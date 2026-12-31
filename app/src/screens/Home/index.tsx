import { useBodyPaint, Page, Active } from "../../monitoring/Page";
import { NearbyLocation } from "./components/NearbyLocation";
import { FeedSkeleton } from "../../components/Skeleton";
import { usePush } from "../../usePush";
import { MassageTitle, massageCategory } from "../Massage";
import { ServiceList } from "../Services";
import { homeRoot } from "../../navigation";
import React, { useState, useRef } from "react";
import { locate, usePosition, useForegroundLocation } from "../../location";
import { View, TextInput, Keyboard, ScrollView, Platform } from "react-native";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useSharedValue,
  measure,
  useAnimatedRef,
  type AnimatedRef,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  type SharedValue,
  useReducedMotion,
} from "react-native-reanimated";
import { useQuery } from "@tanstack/react-query";
import { Daylight } from "../../components/Daylight";
import { useUI } from "../../hooks/useUI";
import { useTrip } from "../../store";
import { api, regionLocale } from "../../api/client";
import { useConfig } from "../../../config";
import { guard, useAuthStore } from "../../auth/store";
import {
  Spinner,
  Icon,
  Label,
  Button,
  Tap,
  ListEnd,
  yellow,
} from "../../components";
import { RegionPicker } from "./components/RegionPicker";
import { ShopBanner, useWarmBanners } from "../../components/ShopBanner";
import { Menu } from "./components/Menu";
import { NearbyMap } from "../NearbyMap";
import { BottomTabs, Secondary } from "./components/BottomTabs";
import PostCard, { CardTitle, cardFooterHeight } from "./components/PostCard";
import { horizontalPager } from "./helpers/pager";
import { useFeedPagination } from "./hooks/useFeedPagination";
import { useFeed } from "./hooks/useFeed";
import { useSearchBar } from "./hooks/useSearchBar";
import { useChannelMotion, ChannelTitle } from "./components/ChannelTitle";
import { measuredFeed, blockSize, gap } from "./helpers/layout";

function useRegions() {
  const point = usePosition((s) => s.point);
  return useQuery({
    queryKey: ["regions", regionLocale, point],
    queryFn: () => api.regions(point),
    staleTime: 60000,
  });
}
export default function Home() {
  useForegroundLocation();
  const { c, width, size, fontScale } = useUI(),
    city = useTrip((s) => s.city),
    setCity = useTrip((s) => s.setCity),
    autoCity = useTrip((s) => s.autoCity),
    config = useConfig((s) => s.config);
  const [tab, setTab] = useState("city"),
    [bottom, setBottom] = useState(0),
    [choose, setChoose] = useState(false);
  const [input, setInput] = useState(""),
    [query, setQuery] = useState(""),
    [category, setCategory] = useState<string>();
  const regions = useRegions();

  React.useEffect(() => {
    const list = regions.data;
    if (!list) return;
    if (autoCity && list.locatedId)
      useTrip.getState().rememberCity(list.locatedId);
    const current = list.items.find((x) => x.id === city);
    const next =
      (autoCity
        ? (list.locatedId ??
          (!usePosition.getState().point
            ? list.items.find((x) => x.id === useTrip.getState().lastCity)?.id
            : undefined))
        : null) ??
      current?.id ??
      list.items[0]?.id;
    if (next && next !== city) {
      useTrip.setState({ city: next });
      setCategory(undefined);
      setTab("city");
    }
  }, [regions.data, city, autoCity]);
  const selected = regions.data?.items.find((x) => x.id === city);
  const lastCity = useTrip((s) => s.lastCity);
  const point = usePosition((s) => s.point);
  const marketId = autoCity
    ? (regions.data?.locatedId ?? (point ? undefined : lastCity))
    : city;
  const market = regions.data?.items.find((r) => r.id === marketId);
  const home = useQuery({
    queryKey: ["home", city, config, regionLocale],
    queryFn: () => api.config(city),
    // Prefetch public configuration while validating the stored city.
    // Do not expose it or request a ranked feed until the region is valid.
    enabled: !!city && (!regions.data || !!selected),
    staleTime: 60000,
  });
  usePush(setBottom);
  useWarmBanners();
  const signedIn = useAuthStore((s) => !!s.session);
  React.useEffect(() => {
    if (!signedIn) {
      if (tab === "following") setTab("city");
      if (bottom === 1 || bottom === 2) setBottom(0);
    }
  }, [signedIn, tab, bottom]);
  const scroll = useRef<LegendListRef>(null);
  const channels = [
    { id: "following", title: "关注" },
    {
      id: "city",
      title: market?.city ?? market?.name ?? (regions.data ? "全球" : "定位"),
    },
    { id: "nearby", title: "附近" },
    ...(selected ? (home.data?.channels ?? []) : []),
  ];
  const serviceScroll = useRef<React.ElementRef<typeof ServiceList>>(null);
  function serviceFor(id: string) {
    const entry =
      id === "city"
        ? home.data?.shortcuts.find((x) => x.id === category)
        : home.data?.channels.find((x) => x.id === id);
    return entry?.layout === "services" ? entry.serviceCategory : undefined;
  }
  const strip = useRef<LegendListRef>(null);
  const found = channels.findIndex((item) => item.id === tab);
  const index = found < 0 ? 1 : found;
  React.useEffect(() => {
    if (!home.data || !selected) return;
    if (found < 0) setTab("city");
    if (
      category &&
      !home.data.shortcuts.some(
        (x) => x.target.kind === "category" && x.target.targetId === category,
      )
    )
      setCategory(undefined);
  }, [home.data, selected, found, category]);

  const position = useSharedValue(index);
  const start = useSharedValue(index);
  const vertical = useSharedValue(false);
  const reduced = useReducedMotion();
  const motion = useChannelMotion(position, index, reduced);
  const bar = useSearchBar();
  const { reset: resetSearchBar } = bar;
  React.useEffect(() => {
    resetSearchBar();
  }, [tab, city, category, query, bottom, choose, resetSearchBar]);
  const last = channels.length - 1;
  React.useLayoutEffect(() => {
    position.value = index;
  }, [index, position]);

  React.useEffect(() => {
    if (index >= 0 && bottom === 0) {
      const frame = requestAnimationFrame(() => {
        void strip.current?.scrollToIndex({
          index,
          animated: !reduced,
          viewPosition: 0.5,
        });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [index, channels.length, bottom, width, reduced]);
  async function switchChannel(id: string) {
    if (id === "following" && !(await guard())) return;
    if (id === "nearby") void locate(true);
    select(id);
  }
  const navHeight = Math.max(46, size(28) * fontScale + 18);
  const bannerRef = useAnimatedRef<View>();
  const swipe = horizontalPager()
    .enabled(!choose && bottom === 0)
    .onTouchesDown((event, manager) => {
      const touch = event.allTouches[0];
      if (!touch || touch.y < navHeight) {
        manager.fail();
        return;
      }
      // Decide ownership at touch-down, before a fast flick can activate the
      // channel pan. Measure in window coordinates after any feed scrolling.
      if (tab !== "city" || category || query || !bannerRef()) return;
      const rect = measure(bannerRef);
      if (
        rect &&
        rect.height > 0 &&
        touch.absoluteX >= rect.pageX &&
        touch.absoluteX <= rect.pageX + rect.width &&
        touch.absoluteY >= rect.pageY &&
        touch.absoluteY <= rect.pageY + rect.height
      )
        manager.fail();
    })
    .onStart(() => {
      vertical.value = false;
      start.value = position.value;
    })
    .onUpdate(({ translationX, translationY }) => {
      if (vertical.value) return;
      if (Math.abs(translationY) > Math.max(12, Math.abs(translationX))) {
        vertical.value = true;
        position.value = index;
        return;
      }
      const lower = Math.max(0, index - 1),
        upper = Math.min(last, index + 1);
      position.value = Math.max(
        lower,
        Math.min(upper, start.value - translationX / width),
      );
    })
    .onEnd(({ velocityX }, success) => {
      if (vertical.value) return;
      if (!success) {
        position.value = withTiming(index, { duration: 150 });
        return;
      }
      const delta = position.value - index;
      const step =
        Math.abs(delta) >= 0.28 ||
        (Math.abs(velocityX) > 540 && delta * velocityX < 0)
          ? Math.sign(delta)
          : 0;
      const target = index + step;
      if (target === 0 && !signedIn && step) {
        position.value = withTiming(index, { duration: 160 });
        runOnJS(switchChannel)("following");
        return;
      }
      position.value = withTiming(target, { duration: 180 }, (done) => {
        if (done && step) runOnJS(switchChannel)(channels[target].id);
      });
    });
  function select(id: string, text = "") {
    setChoose(
      id === "city" && tab === id && !serviceFor(id) && !choose && !text,
    );

    motion.select(channels.findIndex((item) => item.id === id));
    setTab(id);
    setCategory(undefined);
    setInput(text);
    setQuery(text);
    Keyboard.dismiss();
  }
  const massage = serviceFor(tab) === massageCategory;
  const [massageMap, setMassageMap] = useState<{ regionId?: string }>();
  const inlineService = tab === "city" && !!serviceFor(tab) && !massage;
  const clearServiceSearch = () => {
    setInput("");
    setQuery("");
    Keyboard.dismiss();
  };
  const search = () => {
    if (inlineService) {
      setQuery(input.trim());
      Keyboard.dismiss();
      return;
    }
    select("city", input.trim());
    setChoose(false);
  };
  return (
    <View
      ref={homeRoot}
      collapsable={false}
      className="flex-1"
      style={{ backgroundColor: c.page }}
    >
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <View
          className="flex-1"
          style={{ display: bottom === 0 ? "flex" : "none" }}
        >
          <View style={{ backgroundColor: c.card }}>
            {!massage && <Daylight />}
            <View testID="channels" style={{ height: navHeight }}>
              <View
                style={{ flex: 1, opacity: massage ? 0 : 1 }}
                pointerEvents={massage ? "none" : "auto"}
                accessibilityElementsHidden={massage}
                importantForAccessibility={
                  massage ? "no-hide-descendants" : "auto"
                }
              >
                <LegendList
                  ref={strip}
                  onScroll={motion.onScroll}
                  scrollEventThrottle={16}
                  scrollEnabled
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={channels}
                  keyExtractor={(x) => x.id}
                  extraData={tab}
                  estimatedItemSize={80}
                  renderItem={({ item, index: i }) => {
                    const active = tab === item.id,
                      local = item.id === "city";
                    return (
                      <Tap
                        onLayout={(e) =>
                          motion.measure(i, e.nativeEvent.layout.width)
                        }
                        onPress={() => switchChannel(item.id)}
                        android_ripple={{ color: "transparent" }}
                        accessibilityState={{ selected: active }}
                        style={{
                          height: navHeight,
                          paddingHorizontal: size(10),
                        }}
                        className="flex-row items-center gap-0.5"
                      >
                        {local && <Icon name="pin" size={16} />}
                        <ChannelTitle
                          index={i}
                          progress={motion.progress}
                          title={item.title}
                        />
                        {local && <Icon name="down" size={13} />}
                      </Tap>
                    );
                  }}
                />
                <Animated.View
                  pointerEvents="none"
                  style={[
                    {
                      position: "absolute",
                      bottom: 3,
                      zIndex: 2,
                      left: 0,
                      height: 4,
                      width: 26,
                      borderRadius: 2,
                      backgroundColor: yellow,
                    },
                    motion.line,
                  ]}
                />
              </View>
              {massage && bottom === 0 && (
                <MassageTitle
                  back={() => {
                    select("city");
                    setChoose(false);
                  }}
                />
              )}
            </View>
          </View>
          <View style={{ flex: 1, overflow: "hidden" }}>
            {channels.map(({ id }, i) => {
              if (Math.abs(i - index) > 1) return null;
              const active = i === index;
              const service = serviceFor(id);
              const menu =
                id === "city" &&
                home.data &&
                selected &&
                (!active || !query || inlineService) ? (
                  <Menu
                    key={city}
                    parent={swipe}
                    items={home.data.shortcuts}
                    active={category}
                    onSelect={({ target }) => {
                      if (target.kind === "channel")
                        return switchChannel(target.targetId);
                      clearServiceSearch();
                      setCategory(
                        category === target.targetId
                          ? undefined
                          : target.targetId,
                      );
                    }}
                  />
                ) : null;
              return (
                <ChannelPage
                  key={id}
                  position={position}
                  page={i}
                  active={active}
                >
                  {service ? (
                    <ServiceList
                      key={JSON.stringify([service, market?.id])}
                      ref={active ? serviceScroll : undefined}
                      category={service}
                      showMap={
                        service === massageCategory
                          ? (regionId) => {
                              setMassageMap({ regionId });
                              setBottom(3);
                            }
                          : undefined
                      }
                      inline={
                        id === "city" && service !== massageCategory
                          ? {
                              menu,
                              searchHeight: bar.height,
                              query,
                              clear: clearServiceSearch,
                            }
                          : undefined
                      }
                      regionId={market?.id}
                      active={active && bottom === 0}
                      swipe={swipe}
                    />
                  ) : id === "following" && !signedIn ? (
                    <View style={{ paddingTop: bar.height }}>
                      <ListEnd label="登录后查看关注动态" />
                    </View>
                  ) : (
                    <Feed
                      bannerRef={bannerRef}
                      menu={menu}
                      marketId={market?.id}
                      searchHeight={bar.height}
                      swipe={swipe}
                      tab={id}
                      query={active ? query : ""}
                      category={active ? category : undefined}
                      setCategory={setCategory}
                      switchChannel={switchChannel}
                      onScroll={active ? bar.onScroll : undefined}
                      scroll={active && bottom === 0 ? scroll : undefined}
                    />
                  )}
                </ChannelPage>
              );
            })}
            {(inlineService || !serviceFor(channels[index].id)) && (
              <View
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  overflow: "hidden",
                }}
                pointerEvents={bar.hidden ? "none" : "box-none"}
                accessibilityElementsHidden={bar.hidden}
                importantForAccessibility={
                  bar.hidden ? "no-hide-descendants" : "auto"
                }
              >
                <Animated.View
                  style={[{ backgroundColor: c.card }, bar.style]}
                  onLayout={bar.measure}
                >
                  <View
                    className="mx-3 my-1 flex-row items-center rounded-full pl-4"
                    style={{
                      borderWidth: 2,
                      borderColor: yellow,
                      backgroundColor: c.card,
                      boxShadow: c.glow,
                      minHeight: 40,
                    }}
                  >
                    <TextInput
                      accessibilityLabel="搜索内容"
                      onFocus={bar.focus}
                      onBlur={bar.blur}
                      value={input}
                      onChangeText={setInput}
                      returnKeyType="search"
                      onSubmitEditing={search}
                      maxLength={80}
                      placeholder={
                        inlineService
                          ? "搜索商家或服务项目"
                          : home.data?.searchHint
                      }
                      placeholderTextColor={c.sub}
                      style={{
                        fontSize: size(14),
                        flex: 1,
                        minWidth: 0,
                        color: c.ink,
                        padding: 0,
                      }}
                    />
                    {!!query && (
                      <Button
                        label="清除"
                        size="sm"
                        variant="text"
                        onPress={() => {
                          if (inlineService) return clearServiceSearch();
                          select("city");
                          setChoose(false);
                        }}
                      />
                    )}
                    <View style={{ marginVertical: -4, marginRight: 1 }}>
                      <Button label="搜索" onPress={search} />
                    </View>
                  </View>
                </Animated.View>
              </View>
            )}
          </View>
        </View>
      </GestureDetector>
      {choose && regions.data && (
        <RegionPicker
          regions={regions.data}
          close={() => setChoose(false)}
          choose={(id) => {
            setCity(id);
            setCategory(undefined);
            setQuery("");
            setInput("");
            setChoose(false);
          }}
        />
      )}
      {bottom === 3 && (
        <Page name="Map">
          <NearbyMap
            regionId={massageMap?.regionId ?? city}
            city={
              massageMap?.regionId
                ? regions.data?.items.find((r) => r.id === massageMap.regionId)
                    ?.name
                : (selected?.city ?? selected?.name)
            }
            initialCategory={massageMap ? massageCategory : undefined}
          />
        </Page>
      )}
      {(bottom === 1 || bottom === 2) && (
        <View className="flex-1">
          <Page name={bottom === 1 ? "Messages" : "Mine"}>
            <Secondary tab={bottom} onMessages={() => setBottom(1)} />
          </Page>
        </View>
      )}
      {bottom === 0 && <Active name="Home" />}
      <BottomTabs
        active={bottom}
        onChange={async (i) => {
          if ((i === 1 || i === 2) && !(await guard())) return;
          if (i === 3 && !point && usePosition.getState().status === "idle")
            void locate(true);
          if (i === 0 && bottom === 0) {
            serviceScroll.current?.scrollToOffset({ offset: 0 });
            void scroll.current?.scrollToOffset({ offset: 0 });
          }
          if (i !== 3) setMassageMap(undefined);
          setBottom(i);
        }}
      />
    </View>
  );
}

function ChannelPage({
  position,
  page,
  active,
  children,
}: React.PropsWithChildren<{
  position: SharedValue<number>;
  page: number;
  active: boolean;
}>) {
  const { width } = useUI();
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: (page - position.value) * width }],
  }));
  return (
    <Animated.View
      pointerEvents={active ? "auto" : "none"}
      accessibilityElementsHidden={!active}
      importantForAccessibility={active ? "auto" : "no-hide-descendants"}
      style={[{ position: "absolute", top: 0, bottom: 0, width }, style]}
    >
      {children}
    </Animated.View>
  );
}

// Measure only text and fixed-size placeholders, never a second image or
// interactive card. Publish the whole page together, regardless of event order.
function CardMeasures({
  titles,
  width,
  onReady,
}: {
  titles: string[];
  width: number;
  onReady: (values: Map<string, number>) => void;
}) {
  const values = useRef(new Map<string, number>());
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", top: 0, left: gap, width, opacity: 0 }}
    >
      {titles.map((title) => (
        <View
          key={title}
          style={{
            position: "absolute",
            width,
            paddingTop: width,
            paddingBottom: cardFooterHeight,
          }}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            if (h <= 0 || values.current.has(title)) return;
            values.current.set(title, h);
            if (values.current.size === titles.length) onReady(values.current);
          }}
        >
          <CardTitle title={title} />
        </View>
      ))}
    </View>
  );
}

function Feed({
  bannerRef,
  menu,
  marketId,
  searchHeight,
  swipe,
  tab,
  query,
  category,
  setCategory,
  switchChannel,
  scroll,
  onScroll,
}: {
  bannerRef: AnimatedRef<View>;
  menu: React.ReactNode;
  marketId?: string;
  searchHeight: number;
  swipe: ReturnType<typeof horizontalPager>;
  tab: string;
  query: string;
  category?: string;
  setCategory: (value?: string) => void;
  switchChannel: (id: string) => Promise<void>;
  onScroll?: ReturnType<typeof useSearchBar>["onScroll"];
  scroll?: React.RefObject<LegendListRef | null>;
}) {
  const { width, height, fontScale, c } = useUI(),
    city = useTrip((s) => s.city),
    config = useConfig((s) => s.config);
  // Keep Android's native ScrollView in the touch stream even if a drag
  // initially qualifies as a channel swipe and then turns vertical.
  const nativeScroll = React.useMemo(
    () => Gesture.Native().simultaneousWithExternalGesture(swipe),
    [swipe],
  );
  const regions = useRegions();
  const home = useQuery({
    queryKey: ["home", city, config, regionLocale],
    queryFn: () => api.config(city),
    enabled: !!regions.data?.items.some((r) => r.id === city),
    staleTime: 60000,
  });

  const feed = useFeed(
    tab,
    query,
    category,
    !!regions.data && !!scroll,
    marketId,
  );
  const layout = category
    ? home.data?.shortcuts.find((x) => x.id === category)?.layout
    : home.data?.channels.find((x) => x.id === tab)?.layout;
  const single = layout === "card" || tab === "following" || fontScale > 1.35;
  const rowHeight = single ? width + 125 : (width - 24) / 2 + 100;
  useBodyPaint("Home", feed.dataUpdatedAt, !!scroll);
  const layoutKey = JSON.stringify([
    city,
    tab,
    category,
    query,
    width,
    fontScale,
    single,
  ]);
  const [measured, setMeasured] = useState(() => ({
    key: layoutKey,
    heights: new Map<string, number>(),
  }));
  const { rows, missing } = React.useMemo(
    () =>
      measuredFeed(
        feed.data?.pages.flatMap((p) => p.items) ?? [],
        measured.key === layoutKey ? measured.heights : new Map(),
        single,
      ),
    [feed.data, measured, layoutKey, single],
  );
  const measuring = missing.length > 0;
  const loadMore = useFeedPagination(scroll, layoutKey, measuring, feed);

  const point = usePosition((s) => s.point);
  const failure = feed.isError || home.isError || regions.isError;

  if (tab === "nearby" && !point)
    return (
      <View
        style={{ flex: 1, paddingTop: searchHeight, backgroundColor: c.card }}
      >
        <NearbyLocation onBack={() => void switchChannel("city")} />
      </View>
    );
  return (
    <>
      {measuring && (
        <CardMeasures
          key={JSON.stringify([layoutKey, missing])}
          titles={missing}
          width={(width - 3 * gap) / 2}
          onReady={(values) => {
            setMeasured((old) => ({
              key: layoutKey,
              heights: new Map([
                ...(old.key === layoutKey ? old.heights : []),
                ...values,
              ]),
            }));
          }}
        />
      )}
      <LegendList
        style={{ flex: 1 }}
        ref={scroll}
        renderScrollComponent={
          Platform.OS === "android"
            ? (props) => (
                <GestureDetector gesture={nativeScroll}>
                  <ScrollView {...props} />
                </GestureDetector>
              )
            : undefined
        }
        maintainVisibleContentPosition={false}
        extraData={rows}
        getFixedItemSize={single ? undefined : (item) => item.height}
        overScrollMode="never"
        bounces={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        testID={scroll ? "feed" : undefined}
        key={layoutKey}
        data={rows}
        keyExtractor={(x) => x.key}
        estimatedItemSize={single ? rowHeight : (rowHeight * blockSize) / 2}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ paddingTop: searchHeight }}>
            {feed.data?.pages[0]?.items[0]?.outsideNearby && (
              <View style={{ padding: 14, gap: 5 }}>
                <Label muted>附近暂无内容</Label>
                <Label bold>其他地区推荐</Label>
              </View>
            )}
            {menu ? (
              <>
                {menu}
                {!category && (
                  <View
                    ref={bannerRef}
                    collapsable={false}
                    style={{ marginTop: 8, marginHorizontal: gap }}
                  >
                    <ShopBanner slot="home" swipe={swipe} active={!!scroll} />
                  </View>
                )}
              </>
            ) : query ? (
              <Label bold style={{ padding: 12 }}>
                “{query}” 相关结果
              </Label>
            ) : null}
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap,
              paddingHorizontal: gap,
              paddingTop: gap,
            }}
          >
            {item.columns.map((column, index) => (
              <View
                key={index === 0 ? "left" : "right"}
                style={{ flex: 1, gap, marginTop: column.top }}
              >
                {column.posts.map((post) => (
                  <PostCard
                    key={post.id}
                    visible={!!scroll}
                    post={post}
                    single={single}
                  />
                ))}
              </View>
            ))}
          </View>
        )}
        onEndReachedThreshold={0.65}
        ListFooterComponent={
          (feed.isPending || (measuring && !rows.length)) && !failure ? (
            <FeedSkeleton
              single={single}
              rows={Math.max(1, Math.ceil(height / rowHeight))}
            />
          ) : (
            <View style={{ height: 72, justifyContent: "center" }}>
              {feed.isFetching || measuring ? (
                <View style={{ alignItems: "center" }}>
                  <Spinner />
                </View>
              ) : feed.isFetchNextPageError ? (
                <Button
                  label="重试加载更多"
                  variant="text"
                  onPress={loadMore}
                />
              ) : failure ? (
                <Button
                  label="重新加载"
                  variant="secondary"
                  onPress={() => {
                    void home.refetch();
                    void regions.refetch();
                    void feed.refetch();
                  }}
                />
              ) : !rows.length &&
                !query &&
                (!["city", "following", "nearby"].includes(tab) || category) ? (
                <View style={{ alignItems: "center" }}>
                  <Label muted>该主题暂无内容</Label>
                  <Button
                    label="查看全部推荐"
                    variant="text"
                    onPress={() => {
                      setCategory(undefined);
                      if (tab !== "city") void switchChannel("city");
                    }}
                  />
                </View>
              ) : !rows.length ? (
                <ListEnd
                  label={
                    tab === "following"
                      ? "关注作者后在这里查看动态"
                      : tab === "nearby"
                        ? "附近暂无内容"
                        : query
                          ? "没有匹配的内容"
                          : "暂无公开内容"
                  }
                />
              ) : feed.hasNextPage ? (
                <Button label="加载更多" variant="text" onPress={loadMore} />
              ) : (
                <ListEnd />
              )}
            </View>
          )
        }
      />
    </>
  );
}
