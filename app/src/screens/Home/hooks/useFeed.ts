import { useInfiniteQuery } from "@tanstack/react-query";
import { api } from "../../../api/client";
import { useConfig } from "../../../../config";
import { useTrip } from "../../../store";
export function useFeed(tab: string, search: string, categoryId?: string) {
  const { config } = useConfig(),
    regionId = useTrip((s) => s.city);
  const mode =
    tab === "city" || tab === "following" || tab === "nearby" ? tab : "channel";
  return useInfiniteQuery({
    queryKey: ["feed", regionId, tab, search, categoryId, config],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) =>
      search
        ? api.search(regionId, search, pageParam)
        : api.feed({
            regionId,
            mode,
            channelId: mode === "channel" ? tab : undefined,
            categoryId,
            ...(mode === "nearby" ? { lat: "22.54", lng: "114.05" } : {}),
            cursor: pageParam,
            limit: "4",
          }),
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    staleTime: 30000,
  });
}
