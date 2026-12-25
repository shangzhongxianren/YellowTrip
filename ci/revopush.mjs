import { readFileSync, appendFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { createHash } from "node:crypto";

// Match the management API used by the pinned Revopush CLI.
const headers = (token) => ({
  Authorization: "Bearer " + token,
  Accept: "application/vnd.code-push.v2+json",
  "X-CodePush-SDK-Version": "0.0.15",
});

export async function hasBase(url, token, version, build, request = fetch) {
  const params = new URLSearchParams({
    appVersion: version,
    buildNumber: build,
  });
  const response = await request(url + "/basebundle?" + params, {
    headers: headers(token),
    signal: AbortSignal.timeout(20000),
  });
  if (response.status === 404) return false;
  if (!response.ok) throw Error("Revopush baseline HTTP " + response.status);
  const data = await response.json();
  if (data.basebundle === null) return false;
  if (!data.basebundle?.bundleBlobUrl)
    throw Error("Unexpected Revopush baseline response");
  return true;
}

export async function chooseRelease(previous, identity, native, check) {
  if (
    native ||
    previous.identity !== identity ||
    !/^[1-9]\d*$/.test(previous.build || "")
  )
    return "native";
  return (await check(previous.build)) ? "ota" : "native";
}

if (import.meta.main) {
  const env = process.env;
  const platform = env.PLATFORM;
  const name = env.REVOPUSH_APP;
  const key =
    platform === "ios" ? env.REVOPUSH_IOS_KEY : env.REVOPUSH_ANDROID_KEY;
  const token = env.REVOPUSH_ACCESS_KEY;
  if (!name || !key?.trim())
    throw Error("Missing Revopush app or deployment key");
  const apkOnly =
    !token && platform === "android" && process.argv[2] === "plan";
  if (!token && !apkOnly)
    throw Error("Missing REVOPUSH_ACCESS_KEY for publishing");
  const url =
    "https://api.revopush.org/apps/" +
    encodeURIComponent(name) +
    "/deployments/Staging";
  const version = JSON.parse(readFileSync("app/package.json")).version;
  if (!/^\d+\.\d+\.\d+$/.test(version))
    throw Error("Expected major.minor.patch");
  const check = (build) => hasBase(url, token, version, build);
  if (process.argv[2] === "verify") {
    for (let i = 0; i < 6; i++) {
      if (await check(env.NATIVE_BUILD)) process.exit(0);
      await wait(5000);
    }
    throw Error("Registered baseline not visible");
  }
  if (!apkOnly) {
    const res = await fetch(url, {
      headers: headers(token),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok) throw Error("Revopush deployment HTTP " + res.status);
    if ((await res.json()).deployment?.key !== key.trim())
      throw Error("Staging deployment key mismatch");
  } else {
    console.log(
      "::warning::APK only. Revopush publishing disabled without REVOPUSH_ACCESS_KEY.",
    );
  }
  const identity = createHash("sha256")
    .update(JSON.stringify([platform, version, url, env.APP_IDENTIFIER, key]))
    .digest("hex");
  const previous = JSON.parse(env.PREVIOUS);
  const mode = await chooseRelease(
    previous,
    identity,
    apkOnly || env.NATIVE === "true",
    check,
  );
  const build =
    mode === "native"
      ? String(
          Number(env.GITHUB_RUN_NUMBER) * 100 + Number(env.GITHUB_RUN_ATTEMPT),
        )
      : previous.build;
  if (
    !/^[1-9]\d*$/.test(build) ||
    Number(build) > 2100000000 ||
    (mode === "native" && Number(build) <= Number(previous.build || 0))
  )
    throw Error("Invalid or non-increasing native build number");
  console.log(platform, version, build, mode);
  appendFileSync(
    env.GITHUB_ENV,
    "NATIVE_BUILD=" + build + "\nAPP_VERSION=" + version + "\n",
  );
  appendFileSync(
    env.GITHUB_OUTPUT,
    "mode=" +
      mode +
      "\nstate=" +
      JSON.stringify(
        apkOnly
          ? { version, build, mode: "apk-only" }
          : { identity, version, build, mode },
      ) +
      "\n",
  );
}
