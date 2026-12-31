import { Platform } from "react-native";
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
  stableVideo: boolean;
  setStableVideo: (value: boolean) => void;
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
  stableVideo:
    Platform.OS === "android" &&
    (preferences.getBoolean("stableVideo") ??
      /emulator|sdk_gphone|generic_x86|ldplayer|leidian|virtualbox/i.test(
        [
          Platform.constants.Fingerprint,
          Platform.constants.Model,
          Platform.constants.Manufacturer,
        ].join(" "),
      )),
  setStableVideo: (stableVideo) => {
    preferences.set("stableVideo", stableVideo);
    set({ stableVideo });
  },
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
