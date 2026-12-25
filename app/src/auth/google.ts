import { businessError } from "@yellow-trip/contract/schemas";
import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import { api } from "../api/client";
export async function googleLogin() {
  const bytes = await Crypto.getRandomBytesAsync(32);
  const verifier = Array.from(bytes, (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const challenge = (
    await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      verifier,
      { encoding: Crypto.CryptoEncoding.BASE64 },
    )
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  const { url } = await api.google(challenge);
  const redirect = "yellowtrip://auth/callback";
  const result = await WebBrowser.openAuthSessionAsync(url, redirect);
  if (result.type !== "success") return;
  const code = new URL(result.url).searchParams.get("code");
  if (!code || !result.url.startsWith(redirect + "?"))
    throw Error(businessError("GOOGLE"));
  return api.exchange(code, verifier);
}
