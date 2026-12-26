import { create } from "zustand";
import { createMMKV } from "react-native-mmkv";
const preferences = createMMKV({ id: "yellow-trip.preferences" });
export type Theme = "system" | "light" | "dark";
const mode = preferences.getString("theme");
const city = preferences.getString("regionId") ?? "sz";
export const useTrip = create<{
  videoMuted: boolean;
  setVideoMuted: (muted: boolean) => void;
  theme: Theme;
  city: string;
  recent: string[];
  autoCity: boolean;
  useLocation: () => void;
  setTheme: (theme: Theme) => void;
  setCity: (city: string) => void;
}>((set, get) => ({
  videoMuted: preferences.getBoolean("videoMuted") ?? true,
  setVideoMuted: (videoMuted) => {
    preferences.set("videoMuted", videoMuted);
    set({ videoMuted });
  },
  theme: mode === "light" || mode === "dark" ? mode : "system",
  city: String(city),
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
    set({ city, recent, autoCity: false });
  },
}));
