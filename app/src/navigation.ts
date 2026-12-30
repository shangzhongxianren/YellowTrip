import { markVideoTap } from "./monitoring/sentry";
import { useQueryClient } from "@tanstack/react-query";
import { usePosition } from "./location";
import { useAuthStore } from "./auth/store";
import { postOptions } from "./queries/post";
import { createRef } from "react";
import { View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import type { StackNavigationProp } from "@react-navigation/stack";
import type {
  Card,
  InboxCategory,
  ReviewTarget,
} from "@yellow-trip/contract/schemas";
export type Frame = { x: number; y: number; width: number; height: number };
export type Routes = {
  Home: undefined;
  Settings:
    | {
        section:
          | "profile"
          | "notifications"
          | "general"
          | "password"
          | "account"
          | "privacy"
          | "storage"
          | "network"
          | "info"
          | "services"
          | "feedback";
      }
    | undefined;
  Topic: { topic: string; regionId: string };
  Person: { userId: string };
  Connections: { userId: string; tab: "fans" | "following" };
  StoreFavorites: { history: true } | undefined;
  WriteReview: { target: ReviewTarget; name: string };
  MessageGroup: { group: InboxCategory };
  Chat: { id: string; productId?: string };
  Shop: {
    shopId: string;
    fromMap?: boolean;
    cover?: string | null;
    coverTone?: string | null;
  };
  Block: { shopId: string; sectionId: string; itemId: string };
  Product: { shopId: string; productId: string };
  PostDetail: {
    transition?: "slide";
    openComments?: boolean;
    post: Card;
    origin: Frame;
    sourceKey: string;
  };
};
// The home and detail screens share the same safe-area origin.
export const useTripNav = () => useNavigation<StackNavigationProp<Routes>>();
export const homeRoot = createRef<View>();
export function measureCard(
  node: View,
  success: (frame: Frame) => void,
  failure: () => void,
) {
  const root = homeRoot.current;
  if (!root) return failure();
  node.measureLayout(
    root,
    (x, y, width, height) => success({ x, y, width, height }),
    failure,
  );
}
export const sourceViews = new Map<string, View>();
export const coverKey = (p: Card) => p.id + ":" + p.cover.id;
export function useOpenPost() {
  const cache = useQueryClient();
  const nav = useNavigation<StackNavigationProp<Routes, "Home">>();

  return (post: Card, sourceKey: string) => {
    const node = sourceViews.get(sourceKey);
    if (!nav.isFocused()) return;
    if (post.video) markVideoTap(post.id);
    // Detail requests issue a view proof, so start only on a confirmed tap.
    void cache.prefetchQuery(
      postOptions(
        post,
        usePosition.getState().point,
        useAuthStore.getState().session?.userId,
      ),
    );
    const show = (origin: Frame) => {
      if (nav.isFocused())
        nav.navigate("PostDetail", { post, sourceKey, origin });
    };
    const fallback = () => show({ x: 0, y: 0, width: 0, height: 0 });
    if (node) measureCard(node, show, fallback);
    else fallback();
  };
}
