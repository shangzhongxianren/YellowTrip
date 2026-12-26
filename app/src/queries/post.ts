import { queryOptions } from "@tanstack/react-query";
import type { Card } from "@yellow-trip/contract/schemas";
import { api, regionLocale } from "../api/client";
import type { Position } from "../location";
import { postKey } from "./useReaction";

export function postOptions(post: Card, point?: Position, uid?: string) {
  const { id, channelId } = post;
  return queryOptions({
    queryKey: [...postKey(id), point, uid, channelId, regionLocale],
    queryFn: () => api.detail(id, point, channelId),
  });
}
