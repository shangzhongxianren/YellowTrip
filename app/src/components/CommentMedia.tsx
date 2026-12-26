import React, { useState } from "react";
import { View, Modal } from "react-native";
import { Image } from "expo-image";
import { X, ChevronRight, ChevronLeft } from "lucide-react-native";
import { useUI } from "../hooks/useUI";
import { useTripNav } from "../navigation";
import { Tap, Label, Photo } from "./index";
import type { Reply } from "@yellow-trip/contract/schemas";
export function CommentMedia({
  item,
  reply = false,
}: {
  item: Pick<Reply, "images" | "mentions">;
  reply?: boolean;
}) {
  const nav = useTripNav(),
    { c, width } = useUI(),
    [index, show] = useState(-1),
    images = item.images ?? [],
    side = Math.floor((width - (reply ? 124 : 88)) / 3);
  return (
    <>
      {!!item.mentions?.length && (
        <View className="flex-row gap-2 flex-wrap">
          {item.mentions.map((person) => (
            <Tap
              key={person.id}
              onPress={() => nav.push("Person", { userId: person.id })}
            >
              <Label size={14} bold color={c.gold}>
                @{person.nickname}
              </Label>
            </Tap>
          ))}
        </View>
      )}
      {!!images.length && (
        <View className="flex-row flex-wrap" style={{ gap: 4 }}>
          {images.map((uri, i) => (
            <Tap
              key={i}
              accessibilityLabel={"查看评价照片 " + (i + 1)}
              onPress={() => show(i)}
              style={{
                width: images.length === 1 ? side * 2 : side,
                aspectRatio: 1,
                borderRadius: 10,
                overflow: "hidden",
                backgroundColor: c.soft,
              }}
            >
              <Photo uri={uri} />
            </Tap>
          ))}
        </View>
      )}
      {index >= 0 && (
        <Modal visible transparent onRequestClose={() => show(-1)}>
          <View
            style={{
              flex: 1,
              backgroundColor: "#0A0909",
              justifyContent: "center",
            }}
          >
            <Tap
              accessibilityLabel="关闭大图"
              onPress={() => show(-1)}
              style={{ flex: 1 }}
            >
              <Image
                source={{ uri: images[index] }}
                contentFit="contain"
                style={{ flex: 1 }}
              />
            </Tap>
            <Tap
              style={{
                position: "absolute",
                top: 48,
                right: 20,
                backgroundColor: "#222B",
                padding: 10,
                borderRadius: 30,
              }}
              onPress={() => show(-1)}
            >
              <X color="white" />
            </Tap>
            <View
              className="flex-row items-center justify-center gap-6"
              style={{ paddingBottom: 36 }}
            >
              <Tap
                disabled={index === 0}
                onPress={() => show(index - 1)}
                className="p-3"
              >
                <ChevronLeft color="white" />
              </Tap>
              <Label color="white">
                {index + 1} / {images.length}
              </Label>
              <Tap
                disabled={index === images.length - 1}
                onPress={() => show(index + 1)}
                className="p-3"
              >
                <ChevronRight color="white" />
              </Tap>
            </View>
          </View>
        </Modal>
      )}
    </>
  );
}
