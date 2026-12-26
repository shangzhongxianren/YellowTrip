import {
  infiniteQueryOptions,
  queryOptions,
  useQueryClient,
} from "@tanstack/react-query";
import type * as S from "@yellow-trip/contract/schemas";
import { api, regionLocale } from "../api/client";
import { useAuthStore } from "../auth/store";
import { useTripNav } from "../navigation";

export function shopOptions(shopId: string, uid?: string) {
  return infiniteQueryOptions({
    queryKey: ["shop", shopId, regionLocale, uid] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.shop(shopId, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
}

export function reviewOptions(target: S.ReviewTarget, uid?: string) {
  return infiniteQueryOptions({
    queryKey: [
      "reviews",
      target.shopId,
      target.sectionId,
      target.itemId,
      uid,
    ] as const,
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => api.reviews(target, pageParam),
    getNextPageParam: (p) => p.nextCursor,
  });
}

export function productOptions(shopId: string, productId: string) {
  return queryOptions({
    queryKey: ["product", shopId, productId, regionLocale] as const,
    queryFn: () => api.product(shopId, productId),
    staleTime: 60_000,
    gcTime: 20 * 60_000,
  });
}

// Start both requests on a confirmed tap, without fetching every product
// during scrolling. The destination subscribes to the same in-flight queries.
export function useOpenProduct() {
  const nav = useTripNav(),
    cache = useQueryClient();
  return (shopId: string, productId: string) => {
    const uid = useAuthStore.getState().session?.userId;
    void cache.prefetchQuery(productOptions(shopId, productId));
    void cache.prefetchInfiniteQuery(
      reviewOptions({ shopId, itemId: productId }, uid),
    );
    nav.push("Product", { shopId, productId });
  };
}
