import { TextInput } from "../../../components/TextInput";
import React, { useState } from "react";
import * as flags from "country-flag-icons/string/3x2";
import { SvgXml } from "react-native-svg";
import { View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import {
  getCountries,
  getCountryCallingCode,
  type CountryCode,
} from "libphonenumber-js";
import { Check } from "lucide-react-native";
import { Label, Tap, Icon } from "../../../components";
import { useUI } from "../../../hooks/useUI";
import names from "../helpers/regions.json";
const common: CountryCode[] = [
  "CN",
  "HK",
  "TW",
  "TH",
  "VN",
  "SG",
  "MY",
  "JP",
  "KR",
];
const regions = [
  ...common,
  ...getCountries()
    .filter((x) => !common.includes(x))
    .sort((a, b) => names[a].localeCompare(names[b], "zh")),
];
const dial = (iso: CountryCode) => "+" + getCountryCallingCode(iso);
function Flag({ iso }: { iso: CountryCode }) {
  const svg = (flags as Record<string, string>)[iso];
  if (svg)
    return (
      <View style={{ borderRadius: 3, overflow: "hidden" }}>
        <SvgXml xml={svg} width={27} height={18} />
      </View>
    );
  return (
    <Label size={20}>
      {String.fromCodePoint(
        ...iso.split("").map((c) => 127397 + c.charCodeAt(0)),
      )}
    </Label>
  );
}
export function RegionButton({
  iso,
  open,
}: {
  iso: CountryCode;
  open: () => void;
}) {
  const { c } = useUI();
  return (
    <Tap
      accessibilityLabel={"选择国家或地区 " + names[iso] + " " + dial(iso)}
      className="flex-row items-center gap-2 pr-3 mr-3"
      style={{ height: 44, borderRightWidth: 1, borderColor: c.line }}
      onPress={open}
    >
      <Flag iso={iso} />
      <Label size={16}>{dial(iso)}</Label>
      <Icon name="down" size={14} color={c.sub} />
    </Tap>
  );
}
export function Regions({
  iso,
  select,
}: {
  iso: CountryCode;
  select: (value: CountryCode) => void;
}) {
  const [q, query] = useState("");
  const { c } = useUI();
  const term = q.trim().toUpperCase();
  return (
    <View className="flex-1">
      <Label size={22} bold>
        选择国家或地区
      </Label>
      <TextInput
        accessibilityLabel="搜索区号"
        style={{
          marginVertical: 16,
          fontSize: 16,
          borderRadius: 22,
          paddingHorizontal: 16,
          height: 44,
          color: c.ink,
          backgroundColor: c.soft,
        }}
        placeholderTextColor={c.sub}
        placeholder="搜索国家、地区或区号"
        value={q}
        onChangeText={query}
      />
      <LegendList
        key={term}
        data={regions.filter(
          (x) =>
            names[x].includes(term) ||
            x.includes(term) ||
            dial(x).includes(term),
        )}
        keyboardShouldPersistTaps="handled"
        estimatedItemSize={52}
        keyExtractor={(x) => x}
        ListEmptyComponent={<Label muted>暂无匹配地区</Label>}
        renderItem={({ item }) => (
          <Tap
            onPress={() => select(item)}
            className="flex-row items-center gap-3"
            style={{ minHeight: 52 }}
          >
            <Flag iso={item} />
            <Label style={{ flex: 1 }}>{names[item]}</Label>
            {iso === item && <Check color={c.gold} size={18} />}
            <Label muted>{dial(item)}</Label>
          </Tap>
        )}
      />
    </View>
  );
}
