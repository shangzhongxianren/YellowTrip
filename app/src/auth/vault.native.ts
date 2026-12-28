import { createMMKV } from "react-native-mmkv";
import * as SecureStore from "expo-secure-store";
import { getRandomBytesAsync } from "expo-crypto";
export async function openVault() {
  const id =
    "yellow-trip.session." +
    (process.env.EXPO_PUBLIC_APP_ENV || "test") +
    (process.env.EXPO_PUBLIC_MOCK_API === "1" ? ".mock" : "");
  let key = await SecureStore.getItemAsync(id);
  if (!key) {
    const bytes = await getRandomBytesAsync(16);
    const alphabet =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    key = Array.from(bytes, (b) => alphabet[b % 64]).join("");
    await SecureStore.setItemAsync(id, key);
  }
  return createMMKV({ id, encryptionKey: key });
}
