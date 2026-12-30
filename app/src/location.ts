import { create } from "zustand";
import * as Location from "expo-location";
import { AppState } from "react-native";
import { useEffect } from "react";

export type Position = { lat: string; lng: string };
type Status = "idle" | "loading" | "denied" | "disabled" | "failed" | "ready";
export const usePosition = create<{
  point?: Position;
  status: Status;
  canAsk: boolean;
}>(() => ({ status: "idle", canAsk: true }));
let epoch = 0;
export async function locate(prompt: boolean) {
  const id = ++epoch;
  const update = (state: Partial<ReturnType<typeof usePosition.getState>>) => {
    if (id === epoch) usePosition.setState(state);
  };
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    update({ status: "loading" });
    let permission = await Location.getForegroundPermissionsAsync();
    if (id !== epoch) return;
    if (!permission.granted && permission.canAskAgain && prompt) {
      try {
        permission = await Location.requestForegroundPermissionsAsync();
      } catch {
        return update({ point: undefined, status: "denied", canAsk: false });
      }
    }
    if (id !== epoch) return;
    if (!permission.granted)
      return update({
        point: undefined,
        status: prompt ? "denied" : "idle",
        canAsk: permission.canAskAgain,
      });
    // Permission may have been granted in Settings since the last attempt.
    update({ canAsk: true });
    if (!(await Location.hasServicesEnabledAsync()))
      return update({ point: undefined, status: "disabled" });
    const position = await Promise.race([
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(Error("timeout")), 12000);
      }),
    ]);
    update({
      point: {
        lat: position.coords.latitude.toFixed(3),
        lng: position.coords.longitude.toFixed(3),
      },
      status: "ready",
    });
  } catch {
    update({ point: undefined, status: "failed" });
  } finally {
    clearTimeout(timer);
  }
}
export function useForegroundLocation() {
  useEffect(() => {
    void locate(false);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active" && usePosition.getState().status !== "loading")
        void locate(false);
      if (state === "background") {
        epoch++;
        usePosition.setState({ point: undefined, status: "idle" });
      }
    });
    return () => sub.remove();
  }, []);
}
