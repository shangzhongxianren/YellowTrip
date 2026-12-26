import React from "react";
import { View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import type * as S from "@yellow-trip/contract/schemas";
import { useUI } from "../hooks/useUI";
import { Photo, Label, yellow } from "../components";
import {
  Favorite,
  ReviewBar,
  ReviewTitle,
  ReviewFooter,
  ReviewCard,
  useReviews,
} from "./Reviews";
function RichPhoto({ uri }: { uri: string }) {
  const [ratio, set] = React.useState(1);
  return (
    <View
      className="overflow-hidden rounded-xl"
      style={{ aspectRatio: 1 / ratio }}
    >
      <Photo uri={uri} onRatio={set} />
    </View>
  );
}

export function RichBody({
  b,
  i,
  compact = false,
}: {
  b: S.Copy["blocks"][number];
  i: number;
  compact?: boolean;
}) {
  const { c } = useUI();
  return (
    <View
      style={{
        backgroundColor: compact ? "transparent" : c.card,
        marginHorizontal: compact ? 0 : 12,
        paddingHorizontal: compact ? 0 : 16,
        paddingVertical: 9,
      }}
    >
      {b.kind === "image" ? (
        <RichPhoto key={i + b.url} uri={b.url} />
      ) : (
        <Label
          key={i}
          size={b.kind === "heading" ? 19 : 15}
          bold={b.bold || b.kind === "heading"}
          style={[
            { fontStyle: b.italic ? "italic" : "normal" },
            b.kind === "quote" && {
              padding: 12,
              backgroundColor: compact ? c.card : c.soft,
              borderLeftWidth: 4,
              borderColor: yellow,
            },
          ]}
        >
          {b.kind === "bullet" ? "•  " : ""}
          {b.text}
        </Label>
      )}
    </View>
  );
}

export function ItemDiscussion({
  shopId,
  itemId,
  sectionId,
  name,
  header,
  blocks = [],
}: S.ReviewTarget & {
  name: string;
  header: React.ReactElement;
  blocks?: S.Copy["blocks"];
}) {
  const target = { shopId, itemId, sectionId },
    q = useReviews(target),
    { c } = useUI();
  const rows = [
    ...blocks.map((block, index) => ({
      kind: "block" as const,
      block,
      id: "block-" + index,
    })),
    { kind: "title" as const, id: "title" },
    ...(q.data?.pages.flatMap((p) => p.items) ?? []).map((comment) => ({
      kind: "comment" as const,
      id: comment.id,
      comment,
    })),
  ];
  return (
    <View style={{ flex: 1, backgroundColor: c.card }}>
      {!sectionId && (
        <Favorite target={target} saved={q.data?.pages[0].saved} />
      )}
      <LegendList
        style={{ flex: 1 }}
        extraData={q.data}
        data={rows}
        keyExtractor={(row) => row.id}
        estimatedItemSize={105}
        ListHeaderComponent={header}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching && !q.isError)
            void q.fetchNextPage();
        }}
        renderItem={({ item, index }) =>
          item.kind === "block" ? (
            <RichBody b={item.block} i={index} />
          ) : item.kind === "title" ? (
            <ReviewTitle q={q} target={target} name={name} />
          ) : (
            <ReviewCard item={item.comment} />
          )
        }
        ListFooterComponent={<ReviewFooter q={q} />}
      />
      <ReviewBar target={target} name={name} />
    </View>
  );
}
