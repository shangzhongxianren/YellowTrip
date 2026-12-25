import React from "react";
import { View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import { Icon, Label, Tap, yellow, type IconName } from "../../../components";
import { artwork } from "../../../artwork";
import { useUI } from "../../../hooks/useUI";
import { api } from "../../../api/client";
type Items = Awaited<ReturnType<typeof api.config>>["shortcuts"];
export function Menu({
  items,
  active,
  onSelect,
}: {
  items: Items;
  active?: string;
  onSelect: (item: Items[number]) => void;
}) {
  const { c, size, fontScale, width } = useUI();
  const columns = Math.max(
    2,
    Math.min(5, Math.floor(width / (size(13) * 4.5 * fontScale))),
  );
  const h = size(43) + Math.ceil(size(13) * 1.5 * fontScale);
  return (
    <View
      style={{
        height: h * Math.ceil(items.length / columns) + 12,
        backgroundColor: c.card,
        paddingVertical: 6,
      }}
    >
      <LegendList
        data={items}
        estimatedItemSize={h}
        scrollEnabled={false}
        numColumns={columns}
        keyExtractor={(x) => x.id}
        extraData={active}
        renderItem={({ item }) => (
          <Tap
            onPress={() => onSelect(item)}
            accessibilityState={{ selected: item.target.targetId === active }}
            className="items-center justify-center"
            style={{ height: h }}
          >
            <View
              className="rounded-xl"
              style={{
                backgroundColor:
                  active === item.target.targetId ? yellow : "transparent",
              }}
            >
              <Icon
                name={
                  "icons/" + item.iconKey in artwork
                    ? (item.iconKey as IconName)
                    : "pin"
                }
                size={size(37)}
              />
            </View>
            <Label size={13}>{item.label}</Label>
          </Tap>
        )}
      />
    </View>
  );
}
