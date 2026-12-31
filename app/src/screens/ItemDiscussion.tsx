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
      className="overflow-hidden rounded-[23px]"
      style={{ aspectRatio: 1 / ratio }}
    >
      <Photo uri={uri} onRatio={set} reveal />
    </View>
  );
}

// Keep the first two cells in place when the product summary becomes a detail.
const placeholders = [
  { kind: "placeholder" as const, id: "block-0" },
  { kind: "placeholder" as const, id: "block-1" },
];
function BodyPlaceholder({ first }: { first: boolean }) {
  const { size, fontScale } = useUI();
  const line = Math.round(size(30) * fontScale);
  return (
    <View
      style={{
        paddingHorizontal: 22,
        paddingTop: first ? 18 : 8,
        paddingBottom: 8,
      }}
    >
      {first ? (
        (["95%", "68%"] as const).map((width) => (
          <View key={width} style={{ height: line, justifyContent: "center" }}>
            <Skeleton immediate style={{ height: size(16), width }} />
          </View>
        ))
      ) : (
        <Skeleton
          immediate
          style={{ width: "100%", aspectRatio: 1, borderRadius: 23 }}
        />
      )}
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
        paddingHorizontal: 22,
        paddingTop: first ? 24 : heading ? 26 : bullet ? 6 : 10,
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
              backgroundColor: c.honey,
              borderRadius: 20,
            },
          ]}
        >
          {bullet && (
            <View
              style={{
                height: size(30) * fontScale,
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
  const rows = loadingBody
    ? placeholders
    : [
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
      <LegendList<(typeof rows)[number]>
        style={{ flex: 1 }}
        extraData={q.data}
        data={rows}
        keyExtractor={(row) => row.id}
        estimatedItemSize={105}
        ListHeaderComponent={header}
        onEndReached={() => {
          if (!loadingBody && q.hasNextPage && !q.isFetching && !q.isError)
            void q.fetchNextPage();
        }}
        renderItem={({ item, index }) =>
          item.kind === "placeholder" ? (
            <BodyPlaceholder first={index === 0} />
          ) : item.kind === "block" ? (
            <RichBody b={item.block} first={index === 0} />
          ) : item.kind === "title" ? (
            <ReviewTitle q={q} target={target} name={name} />
          ) : (
            <ReviewCard item={item.comment} />
          )
        }
        ListFooterComponent={loadingBody ? null : <ReviewFooter q={q} />}
      />
      <ReviewBar target={target} name={name} />
    </View>
  );
}
