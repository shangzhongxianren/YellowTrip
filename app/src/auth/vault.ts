// Offline browser preview only. Never store production credentials on web.
import { createMMKV } from "react-native-mmkv";
export const openVault = async () =>
  createMMKV({ id: "yellow-trip.mock.preview" });
