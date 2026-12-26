import React from "react";
import { View } from "react-native";
import { LegendList } from "@legendapp/list/react-native";
import type * as S from "@yellow-trip/contract/schemas";
import { useUI } from "../hooks/useUI";
import { Skeleton } from "../components/Skeleton";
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

function RichBody({
  b,
  first,
}: {
  b: S.Copy["blocks"][number];
  first: boolean;
}) {
  const { c, size, fontScale } = useUI();
  const heading = b.kind === "heading",
    quote = b.kind === "quote",
    bullet = b.kind === "bullet";
  return (
    <View
      style={{
        paddingHorizontal: 18,
        paddingTop: first ? 18 : heading ? 20 : bullet ? 4 : 8,
        paddingBottom: bullet ? 4 : 8,
      }}
    >
      {b.kind === "image" ? (
        <RichPhoto key={b.url} uri={b.url} />
      ) : (
        <View
          style={[
            { flexDirection: "row", alignItems: "flex-start" },
            quote && {
              borderLeftWidth: 3,
              borderLeftColor: yellow,
              paddingVertical: 12,
              paddingHorizontal: 14,
              backgroundColor: c.soft,
            },
          ]}
        >
          {bullet && (
            <View
              style={{
                height: size(26) * fontScale,
                width: 18,
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  height: 6,
                  width: 6,
                  borderRadius: 2,
                  backgroundColor: c.gold,
                }}
              />
            </View>
          )}
          <Label
            variant={heading ? "heading" : quote ? "quote" : "body"}
            bold={b.bold}
            style={{ flex: 1, fontStyle: b.italic ? "italic" : "normal" }}
          >
            {b.text}
          </Label>
        </View>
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
  loadingBody = false,
}: S.ReviewTarget & {
  name: string;
  header: React.ReactElement;
  loadingBody?: boolean;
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
        data={loadingBody ? [] : rows}
        keyExtractor={(row) => row.id}
        estimatedItemSize={105}
        ListHeaderComponent={header}
        onEndReached={() => {
          if (q.hasNextPage && !q.isFetching && !q.isError)
            void q.fetchNextPage();
        }}
        renderItem={({ item, index }) =>
          item.kind === "block" ? (
            <RichBody b={item.block} first={index === 0} />
          ) : item.kind === "title" ? (
            <ReviewTitle q={q} target={target} name={name} />
          ) : (
            <ReviewCard item={item.comment} />
          )
        }
        ListFooterComponent={
          loadingBody ? (
            <View className="gap-3 p-4">
              <Skeleton immediate style={{ height: 16, width: "95%" }} />
              <Skeleton immediate style={{ height: 16, width: "68%" }} />
              <Skeleton immediate style={{ height: 160, borderRadius: 12 }} />
            </View>
          ) : (
            <ReviewFooter q={q} />
          )
        }
      />
      <ReviewBar target={target} name={name} />
    </View>
  );
}
