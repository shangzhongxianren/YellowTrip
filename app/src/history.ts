import { useEffect, useMemo, useRef } from "react";
import { Alert } from "react-native";
import { createMMKV, useMMKVBoolean, useMMKVString } from "react-native-mmkv";
import type { Card, Store, Goods } from "@yellow-trip/contract/schemas";
import { useAuthStore } from "./auth/store";

const storage = createMMKV({ id: "yellow-trip.history" });
export type Entry = {
  name: string;
  cover: string | null;
  subtitle: string;
  rating?: number | null;
} & (
  | { kind: "content"; post: Card }
  | { kind: "shop"; shopId: string; coverTone?: string | null }
  | { kind: "product"; shopId: string; productId: string }
);
type Visit = Entry & { time: number };
export const entryKey = (e: Entry) =>
  JSON.stringify(
    e.kind === "content"
      ? [e.kind, e.post.id]
      : [e.kind, e.shopId, e.kind === "product" ? e.productId : null],
  );
export function contentEntry(post: Card): Entry {
  return {
    kind: "content",
    post,
    name: post.title,
    cover: post.cover.url,
    subtitle: post.placeName || post.author.nickname,
  };
}
function parse(raw?: string): Visit[] {
  try {
    const rows = JSON.parse(raw ?? "[]");
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}
const key = (uid: string) => "history." + uid;
export function useHistory(uid: string) {
  const [raw] = useMMKVString(key(uid), storage);
  return useMemo(() => parse(raw), [raw]);
}
export function usePaused(uid: string) {
  return useMMKVBoolean("paused." + uid, storage);
}
export function confirmClear(uid: string) {
  Alert.alert(
    "清空全部浏览记录？",
    "将删除此账号在本机的商户、商品和内容浏览记录，收藏不受影响。",
    [
      { text: "取消", style: "cancel" },
      {
        text: "清空全部",
        style: "destructive",
        onPress: () => storage.remove(key(uid)),
      },
    ],
  );
}
export function useVisit(data: Store | Goods | Card | undefined) {
  const uid = useAuthStore((s) => s.session?.userId);
  const last = useRef<string>("");
  useEffect(() => {
    if (!uid || !data) return;
    const entry: Entry =
      "products" in data
        ? {
            kind: "shop",
            coverTone: data.coverTone,
            shopId: data.shopId,
            name: data.name,
            cover: data.cover,
            rating: data.rating,
            subtitle: [data.category, data.address].filter(Boolean).join(" · "),
          }
        : "priceMinor" in data
          ? {
              kind: "product",
              shopId: data.shopId,
              productId: data.id,
              name: data.name,
              cover: data.cover,
              subtitle:
                data.shopName +
                " · " +
                new Intl.NumberFormat("zh-CN", {
                  style: "currency",
                  currency: data.currency,
                }).format(data.priceMinor / 100),
            }
          : contentEntry(data);
    const id = entryKey(entry);
    if (last.current === uid + id) return;
    last.current = uid + id;
    if (storage.getBoolean("paused." + uid)) return;
    const rows = parse(storage.getString(key(uid))).filter(
      (x) => entryKey(x) !== id,
    );
    storage.set(
      key(uid),
      JSON.stringify([{ ...entry, time: Date.now() }, ...rows.slice(0, 199)]),
    );
  }, [uid, data]);
}
