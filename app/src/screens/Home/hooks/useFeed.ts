import { useInfiniteQuery } from "@tanstack/react-query";
import { usePosition } from "../../../location";
import { useAuthStore } from "../../../auth/store";
import { api, regionLocale } from "../../../api/client";
import { useConfig } from "../../../../config";
import { useTrip } from "../../../store";
export function useFeed(
  tab: string,
  search: string,
  categoryId?: string,
  validRegion = true,
  marketId?: string,
) {
  const { config } = useConfig(),
    regionId = useTrip((s) => s.city);
  const point = usePosition((s) => s.point),
    uid = useAuthStore((s) => s.session?.userId);
  const mode =
    tab === "city" || tab === "following" || tab === "nearby" ? tab : "channel";
  return useInfiniteQuery({
    queryKey: [
      "feed",
      search ? regionId : marketId,
      tab,
      search,
      categoryId,
      config,
      // Match the server's cursor grid while preserving full precision on first load.
      ...[point?.lat, point?.lng].map((v) => (v ? Number(v).toFixed(2) : null)),
      regionLocale,
      uid,
    ],
    enabled:
      validRegion &&
      (mode !== "nearby" || !!point) &&
      (mode !== "following" || !!uid),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      search
        ? api.search(regionId, search, pageParam, point)
        : api.feed({
            regionId: marketId,
            mode,
            channelId: mode === "channel" ? tab : undefined,
            categoryId,
            ...point,
            cursor: pageParam,
            limit: "4",
          }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 30000,
  });
}
