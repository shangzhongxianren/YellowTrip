import { create } from "zustand";
import { createMMKV } from "react-native-mmkv";
const preferences = createMMKV({ id: "yellow-trip.preferences" });
export type Theme = "system" | "light" | "dark";
const mode = preferences.getString("theme");
const city = preferences.getNumber("city") ?? 0;
export const useTrip = create<{
  theme: Theme;
  city: string;
  setTheme: (theme: Theme) => void;
  setCity: (city: string) => void;
}>((set) => ({
  theme: mode === "light" || mode === "dark" ? mode : "system",
  city: String(city),
  setTheme: (theme) => {
    preferences.set("theme", theme);
    set({ theme });
  },
  setCity: (city) => {
    preferences.set("city", Number(city));
    set({ city });
  },
}));
