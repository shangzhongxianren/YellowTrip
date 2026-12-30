import { useEffect, useRef, type RefObject } from "react";
import { useIsFocused } from "@react-navigation/native";
import type { LegendListRef } from "@legendapp/list/react-native";
import type { useFeed } from "./useFeed";

export function useFeedPagination(
  scroll: RefObject<LegendListRef | null> | undefined,
  layoutKey: string,
  measuring: boolean,
  feed: ReturnType<typeof useFeed>,
) {
  const {
    data,
    error,
    isFetchNextPageError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    refetch,
    isEnabled,
  } = feed;
  const focused = useIsFocused();
  const pages = data?.pages.length ?? 0;
  const recovered = useRef<string | null>(null);
  const invalidCursor =
    isFetchNextPageError && error && "code" in error && error.code === "FILTER";
  const canLoad =
    focused &&
    !!scroll &&
    isEnabled &&
    !measuring &&
    !isFetching &&
    hasNextPage;

  useEffect(() => {
    const key = JSON.stringify([layoutKey, pages]);
    if (recovered.current !== key) recovered.current = null;
    if (!canLoad || !invalidCursor || recovered.current) return;
    // Ranked cursors share a ten-minute snapshot. Rebuild the loaded pages
    // once from page one, keeping the old cards visible during the refresh.
    recovered.current = key;
    void refetch({ cancelRefetch: false });
  }, [layoutKey, pages, canLoad, invalidCursor, refetch]);

  useEffect(() => {
    const list = scroll?.current;
    if (!list || !canLoad || error) return;
    // A one-shot end event may have fired while cards were being measured,
    // the tab was inactive or a refresh was in flight. Recheck after layout.
    let frame: number | undefined;
    const check = () => {
      if (frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        if (scroll?.current !== list) return;
        const state = list.getState();
        if (state.scrollLength > 0 && state.isNearEnd)
          void fetchNextPage({ cancelRefetch: false });
      });
    };
    const state = list.getState();
    const unsubscribe = state.listen("isNearEnd", check);
    const ready = state.listen("readyToRender", check);
    check();
    return () => {
      unsubscribe();
      ready();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [scroll, layoutKey, canLoad, error, fetchNextPage, data]);

  return function loadMore() {
    if (!canLoad) return;
    if (invalidCursor) void refetch({ cancelRefetch: false });
    else void fetchNextPage({ cancelRefetch: false });
  };
}
