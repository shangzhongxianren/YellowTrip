import { TextInput } from "../../../components/TextInput";
import { LegendList, type LegendListRef } from "@legendapp/list/react-native";
import React, { useState, useRef } from "react";
import { View, Modal, ScrollView, Keyboard } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { Regions } from "@yellow-trip/contract/schemas";
import { Label, Tap, Icon, yellow } from "../../../components";
import { useTrip } from "../../../store";
import { useUI } from "../../../hooks/useUI";
import { locate, usePosition } from "../../../location";
type Region = ReturnType<typeof Regions.parse>["items"][number];
const title = (item: Region) => item.city || item.name;
const key = (item: Region) => item.cityId || item.id;
const local = (item: Region) =>
  !item.countryId || item.countryId.toLowerCase() === "cn";
const letters = "ABCDEFGHJKLMNOPQRSTWXYZ";
const starts = Array.from("阿八嚓哒妸发旮哈击喀垃妈拿哦啪期然撒塌挖昔压匝");
const order = new Intl.Collator("zh-CN-u-co-pinyin");
function initial(value: string) {
  if (/^[a-z]/i.test(value)) return value[0].toUpperCase();
  for (let i = starts.length - 1; i >= 0; i--)
    if (order.compare(value, starts[i]) >= 0) return letters[i];
  return "#";
}
export function RegionPicker({
  regions,
  close,
  choose,
}: {
  regions: ReturnType<typeof Regions.parse>;
  close: () => void;
  choose: (id: string) => void;
}) {
  const { c, width } = useUI();
  const { city, recent, useLocation: enableLocation } = useTrip();
  const status = usePosition((s) => s.status);
  const [search, setSearch] = useState("");
  const list = regions.items;
  const selected = list.find((x) => x.id === city);
  const [inside, setInside] = useState(!selected || local(selected));
  const [active, setActive] = useState(0);
  const scroll = useRef<LegendListRef>(null);
  const byCity = new Map<string, Region>();
  for (const area of list) {
    if (area.id === area.cityId || !byCity.has(key(area)))
      byCity.set(key(area), area);
  }
  const cities = [...byCity.values()];
  const group = new Map<string, Region[]>();
  for (const city of cities
    .filter((x) => local(x) === inside)
    .sort((a, b) => order.compare(title(a), title(b)))) {
    const section = inside ? initial(title(city)) : city.country || "其他";
    if (!group.has(section)) group.set(section, []);
    group.get(section)!.push(city);
  }
  const groups = [...group].sort(([a], [b]) =>
    inside ? a.localeCompare(b) : order.compare(a, b),
  );
  const term = search.trim().toLowerCase();
  const results = list.filter((x) =>
    [x.city, x.name, x.country].some((s) => s?.toLowerCase().includes(term)),
  );
  const history = [city, ...recent]
    .map((id) => list.find((x) => x.id === id))
    .filter(
      (item, i, arr): item is Region =>
        !!item && arr.findIndex((x) => x && key(x) === key(item)) === i,
    );
  const locating = status === "loading";
  function jump(i: number) {
    setActive(i);
    void scroll.current?.scrollToIndex({
      index: i,
      animated: true,
      viewPosition: 0,
    });
  }
  function chip(item: Region, columns: number) {
    const current = selected && key(item) === key(selected);
    return (
      <View
        key={item.id}
        style={{ width: columns === 2 ? "50%" : "33.33%", padding: 4 }}
      >
        <Tap
          onPress={() => choose(item.id)}
          accessibilityState={{ selected: current }}
          style={{
            borderRadius: 24,
            backgroundColor: current ? c.honey : c.soft,
            alignItems: "center",
            paddingVertical: 9,
            paddingHorizontal: 4,
          }}
        >
          <Label lines={1} bold={current} color={current ? c.gold : c.ink}>
            {title(item)}
          </Label>
        </Tap>
      </View>
    );
  }
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: c.page, alignItems: "center" }}
      >
        <View style={{ width, flex: 1 }}>
          <View
            style={{
              backgroundColor: c.card,
              paddingHorizontal: 12,
              paddingTop: 8,
            }}
          >
            <View className="flex-row items-center gap-3">
              <Tap
                accessibilityLabel="关闭地区选择"
                onPress={close}
                hitSlop={10}
              >
                <Label size={27}>×</Label>
              </Tap>
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="搜索城市、区县或国家"
                placeholderTextColor={c.sub}
                clearButtonMode="while-editing"
                style={{
                  flex: 1,
                  borderRadius: 24,
                  borderWidth: 2,
                  borderColor: yellow,
                  color: c.ink,
                  paddingHorizontal: 16,
                  height: 42,
                }}
              />
            </View>
            <View className="flex-row justify-center gap-8">
              {["境内", "国际 / 港澳台"].map((label, i) => (
                <Tap
                  key={label}
                  accessibilityState={{ selected: inside === (i === 0) }}
                  onPress={() => {
                    setInside(i === 0);
                    setActive(0);
                    setSearch("");
                    Keyboard.dismiss();
                    void scroll.current?.scrollToOffset({
                      offset: 0,
                      animated: false,
                    });
                  }}
                  style={{
                    paddingVertical: 10,
                    borderBottomWidth: 3,
                    borderColor: inside === (i === 0) ? yellow : "transparent",
                  }}
                >
                  <Label bold={inside === (i === 0)} size={16}>
                    {label}
                  </Label>
                </Tap>
              ))}
            </View>
          </View>
          {term ? (
            <LegendList
              data={results}
              estimatedItemSize={52}
              keyExtractor={(item) => item.id}
              keyboardShouldPersistTaps="handled"
              style={{ backgroundColor: c.card }}
              renderItem={({ item: x }) => (
                <Tap
                  onPress={() => choose(x.id)}
                  style={{
                    padding: 16,
                    borderBottomWidth: 1,
                    borderColor: c.line,
                  }}
                >
                  <Label>
                    {[x.country, x.city, x.name].filter(Boolean).join(" · ")}
                  </Label>
                </Tap>
              )}
              ListEmptyComponent={
                <Label style={{ padding: 20 }} muted>
                  没有匹配的已开放地区
                </Label>
              }
            />
          ) : (
            <>
              <View
                style={{
                  backgroundColor: c.card,
                  padding: 12,
                  marginVertical: 6,
                }}
              >
                <View className="flex-row justify-between items-center">
                  <Label muted size={12}>
                    当前定位 / 最近访问
                  </Label>
                  <Tap
                    onPress={() => {
                      enableLocation();
                      void locate(true);
                    }}
                    disabled={locating}
                    className="flex-row items-center gap-1"
                  >
                    <Icon name="pin" color={c.gold} size={15} />
                    <Label size={13} color={c.gold}>
                      {locating
                        ? "定位中"
                        : status === "denied"
                          ? "定位未授权"
                          : status === "ready" && !regions.locatedId
                            ? "附近未开放"
                            : "自动定位"}
                    </Label>
                  </Tap>
                </View>
                <View className="flex-row flex-wrap">
                  {history.slice(0, 6).map((x) => chip(x, 3))}
                </View>
              </View>
              <View
                className="flex-row flex-1"
                style={{ backgroundColor: c.card }}
              >
                {!inside && groups.length > 0 && (
                  <ScrollView style={{ maxWidth: 94, backgroundColor: c.soft }}>
                    {groups.map(([name], i) => (
                      <Tap
                        key={name}
                        onPress={() => jump(i)}
                        style={{
                          paddingVertical: 15,
                          paddingHorizontal: 10,
                          backgroundColor: i === active ? c.card : c.soft,
                        }}
                      >
                        <Label
                          bold={i === active}
                          color={i === active ? c.gold : c.ink}
                        >
                          {name}
                        </Label>
                      </Tap>
                    ))}
                  </ScrollView>
                )}
                <LegendList
                  ref={scroll}
                  key={String(inside)}
                  data={groups}
                  keyExtractor={(x) => x[0]}
                  estimatedItemSize={130}
                  style={{ flex: 1 }}
                  contentContainerStyle={{ padding: 12, paddingBottom: 80 }}
                  onViewableItemsChanged={({ viewableItems }) => {
                    if (!inside && viewableItems.length)
                      setActive(viewableItems[0].index ?? 0);
                  }}
                  ListHeaderComponent={
                    inside && groups.length ? (
                      <View>
                        {cities.some((x) => local(x) && x.popular) && (
                          <Label muted size={12}>
                            热门城市
                          </Label>
                        )}
                        <View className="flex-row flex-wrap my-2">
                          {cities
                            .filter((x) => local(x) && x.popular)
                            .slice(0, 12)
                            .map((x) => chip(x, 3))}
                        </View>
                        <Label muted size={12}>
                          全部城市
                        </Label>
                      </View>
                    ) : null
                  }
                  ListEmptyComponent={<Label muted>暂无开放城市</Label>}
                  renderItem={({ item: [name, items] }) => (
                    <View style={{ paddingTop: 12 }}>
                      <Label bold muted size={13}>
                        {name}
                      </Label>
                      {inside ? (
                        items.map((x) => (
                          <Tap
                            key={x.id}
                            onPress={() => choose(x.id)}
                            style={{
                              paddingVertical: 13,
                              borderBottomWidth: 1,
                              borderColor: c.line,
                            }}
                          >
                            <Label size={16}>{title(x)}</Label>
                          </Tap>
                        ))
                      ) : (
                        <View className="flex-row flex-wrap">
                          {items.map((x) => chip(x, 2))}
                        </View>
                      )}
                    </View>
                  )}
                />
                {inside && (
                  <ScrollView
                    style={{ maxWidth: 34 }}
                    contentContainerStyle={{
                      flexGrow: 1,
                      justifyContent: "center",
                    }}
                  >
                    {groups.map(([name], i) => (
                      <Tap
                        key={name}
                        onPress={() => jump(i)}
                        style={{ padding: 7 }}
                      >
                        <Label size={12} bold>
                          {name}
                        </Label>
                      </Tap>
                    ))}
                  </ScrollView>
                )}
              </View>
            </>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
