import { create } from "zustand";
import { createMMKV } from "react-native-mmkv";
const preferences = createMMKV({ id: "yellow-trip.preferences" });
export type Theme = "system" | "light" | "dark";
const mode = preferences.getString("theme");
const city =
  preferences.getString("regionId") ??
  preferences.getString("lastCity") ??
  "sz";
export const useTrip = create<{
  large: boolean;
  setLarge: (large: boolean) => void;
  theme: Theme;
  city: string;
  recent: string[];
  autoCity: boolean;
  lastCity?: string;
  rememberCity: (id: string) => void;
  useLocation: () => void;
  setTheme: (theme: Theme) => void;
  setCity: (city: string) => void;
}>((set, get) => ({
  large: preferences.getBoolean("large") ?? false,
  setLarge: (large) => {
    preferences.set("large", large);
    set({ large });
  },
  theme: mode === "light" || mode === "dark" ? mode : "system",
  city: String(city),
  lastCity:
    preferences.getString("lastCity") ?? preferences.getString("regionId"),
  rememberCity: (id) => {
    if (get().lastCity === id) return;
    preferences.set("lastCity", id);
    set({ lastCity: id });
  },
  recent:
    preferences.getString("recentRegions")?.split(",").filter(Boolean) ?? [],
  autoCity:
    preferences.getBoolean("autoCity") ?? !preferences.contains("regionId"),
  useLocation: () => {
    preferences.set("autoCity", true);
    set({ autoCity: true });
  },
  setTheme: (theme) => {
    preferences.set("theme", theme);
    set({ theme });
  },
  setCity: (city) => {
    preferences.set("regionId", city);
    preferences.set("autoCity", false);
    const recent = [city, ...get().recent.filter((id) => id !== city)].slice(
      0,
      8,
    );
    preferences.set("recentRegions", recent.join(","));
    get().rememberCity(city);
    set({ city, recent, autoCity: false });
  },
}));
