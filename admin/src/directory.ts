import { create } from "zustand";
import { useQuery } from "@tanstack/react-query";
import { regions } from "./api";

export type Area = { id: string; country: string; city: string; name: string };
export type Shop = {
  name: string;
  region: string;
  address: string;
  category: string;
  active: boolean;
};
export const seedShops: Shop[] = [
  "听海·海景民宿",
  "巷里炭火烧烤",
  "红砖艺术空间",
  "山间小舍",
  "橙光咖啡",
].map((name, i) => ({
  name,
  region: ["dp", "sz", "sz", "lh", "sz"][i],
  address: ["大鹏半岛", "桂庙路", "华侨城", "梧桐山", "南头古城"][i],
  category: ["住宿", "餐饮", "展览", "住宿", "咖啡"][i],
  active: true,
}));
export const useDirectory = create<{
  shops: Shop[];
  changes: Area[];
  saveArea: (a: Area) => void;
  saveShop: (s: Shop, i: number) => void;
}>((set) => ({
  shops: seedShops,
  changes: [],
  saveArea: (a) =>
    set((s) => ({ changes: [...s.changes.filter((x) => x.id !== a.id), a] })),
  saveShop: (shop, i) =>
    set((s) => ({
      shops:
        i < 0
          ? [...s.shops, shop]
          : s.shops.map((v, j) => (i === j ? shop : v)),
    })),
}));
export function useAreas() {
  const query = useQuery({
    queryKey: ["regions"],
    queryFn: regions,
    staleTime: 60000,
  });
  const { changes } = useDirectory();
  const list = new Map<string, Area>();
  for (const a of query.data ?? [])
    list.set(a.id, { ...a, city: a.city ?? a.name, country: a.country ?? "" });
  for (const a of changes) list.set(a.id, a);
  return {
    areas: [...list.values()],
    label: (id: string) => {
      const a = list.get(id);
      return a ? [a.country, a.city, a.name].filter(Boolean).join(" · ") : "";
    },
    query,
  };
}
export function mapSearch(text: string) {
  return (
    "https://www.google.com/maps/search/?api=1&query=" +
    encodeURIComponent(text)
  );
}
export function validMap(value: string) {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:" || u.username || u.password || u.port)
      return false;
    if (u.hostname === "maps.app.goo.gl") return u.pathname.length > 1;
    if (u.hostname === "goo.gl") return u.pathname.startsWith("/maps/");
    if (u.hostname === "maps.google.com") return true;
    return (
      ["google.com", "www.google.com"].includes(u.hostname) &&
      /^\/maps(\/|$)/.test(u.pathname)
    );
  } catch {
    return false;
  }
}
