import { execFileSync } from "node:child_process";

export function changedPaths(sha) {
  const git = (...args) =>
    execFileSync("git", args, { encoding: "utf8", maxBuffer: 32e6 });
  if (sha && !/^[0-9a-f]{40}$/.test(sha)) throw Error("Invalid deployment SHA");
  try {
    if (sha) git("cat-file", "-e", sha + "^{commit}");
  } catch {
    console.warn(
      "Deployment commit unavailable. Rebuilding from tracked files.",
    );
    sha = null;
  }
  return (
    sha
      ? git("diff", "--name-only", "--no-renames", "-z", sha, "HEAD", "--")
      : git("ls-files", "-z")
  )
    .split("\0")
    .filter(Boolean);
}

// Every consumer rebuilds when shared code, assets or root dependency inputs change.
const shared =
  /^(contract|shared|packages|assets)\/|^(package\.json|pnpm-(lock|workspace)\.yaml|\.npmrc)$/;

export function classify(target, paths) {
  const mobile = ["android", "ios"].includes(target);
  const other = target === "ios" ? "android" : "ios";
  const relevant = paths.filter((path) => {
    if (/\.mdx?$/i.test(path) || /\/(README|\.gitignore)$/.test(path))
      return false;
    if (shared.test(path)) return true;
    if (target === "android" && path === "ci/android.sh") return true;
    if (target === "ios" && /^ci\/ios(-simulator)?\.sh$/.test(path)) return true;
    if (!mobile) return path.startsWith(target + "/");
    return path.startsWith("app/") && !path.startsWith("app/" + other + "/");
  });
  const native =
    mobile &&
    relevant.some(
      (path) =>
        path === "ci/android.sh" ||
        /^ci\/ios(-simulator)?\.sh$/.test(path) ||
        /^app\/(android|ios|plugins|modules|native|patches)\//.test(path) ||
        /^app\/(app\.config\.|app\.json$|assets\/(icon|mark)\.|react-native\.config\.|expo-module\.config\.)/.test(
          path,
        ) ||
        /(^|\/)(package\.json|pnpm-(lock|workspace)\.yaml|Podfile(\.lock)?|\.npmrc)$/.test(
          path,
        ) ||
        /\.(kt|kts|java|gradle|swift|m|mm|plist|entitlements|podspec|cpp|h|c|aar|so|xcconfig)$/i.test(
          path,
        ),
    );
  return { deploy: relevant.length > 0, native };
}
