import { create } from "zustand";
import { useQuery } from "@tanstack/react-query";
import { regions, saveRegion, saveMerchant } from "./api";

export type Area = { id: string; country: string; city: string; name: string };
export type Shop = {
  id?: string;
  balanceMinor?: number;
  lockedMinor?: number;
  name: string;
  region: string;
  address: string;
  category: string;
  active: boolean;
};
export const useDirectory = create<{
  shops: Shop[];
  saveArea: (a: Area) => Promise<void>;
  saveShop: (s: Shop, i: number) => Promise<void>;
}>(() => ({
  shops: [],
  saveArea: async (a) => {
    await saveRegion(a);
  },
  saveShop: async (shop) => {
    await saveMerchant({ ...shop, id: shop.id || crypto.randomUUID() });
  },
}));
export function useAreas() {
  const query = useQuery({
    queryKey: ["regions"],
    queryFn: regions,
    staleTime: 60000,
  });
  const list = new Map<string, Area>();
  for (const a of query.data ?? [])
    list.set(a.id, { ...a, city: a.city ?? a.name, country: a.country ?? "" });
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
