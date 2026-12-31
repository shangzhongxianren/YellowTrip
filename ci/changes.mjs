import { isDeepStrictEqual } from "node:util";
import { parse } from "yaml";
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
    if (target === "ios" && /^ci\/ios(-simulator)?\.sh$/.test(path))
      return true;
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

// A new standalone admin package doesn't alter an installed native baseline.
// Never waive an existing snapshot, peer resolution, setting or importer change.
export function adminAdditionsOnly(previous, current) {
  const before = parse(previous),
    after = parse(current);
  if (
    !before.importers?.app ||
    !before.importers.admin ||
    !after.importers?.admin
  )
    return false;
  const additions = Object.entries(
    after.importers.admin.dependencies ?? {},
  ).filter(
    ([name]) => !Object.hasOwn(before.importers.admin.dependencies ?? {}, name),
  );
  if (!additions.length) return false;
  for (const [name, dep] of additions) {
    const id = name + "@" + dep.version;
    if (
      before.packages[id] ||
      before.snapshots[id] ||
      !after.packages[id] ||
      !isDeepStrictEqual(after.snapshots[id], {})
    )
      return false;
    delete after.snapshots[id];
    delete after.packages[id];
    delete after.importers.admin.dependencies[name];
  }
  return isDeepStrictEqual(before, after);
}
export function deploymentChanges(name, sha) {
  const paths = changedPaths(sha);
  if (
    sha &&
    ["ios", "android"].includes(name) &&
    paths.includes("pnpm-lock.yaml") &&
    paths.includes("admin/package.json")
  ) {
    try {
      const lock = (ref) =>
        execFileSync("git", ["show", ref + ":pnpm-lock.yaml"], {
          encoding: "utf8",
          maxBuffer: 32e6,
        });
      if (adminAdditionsOnly(lock(sha), lock("HEAD")))
        return classify(
          name,
          paths.filter((p) => p !== "pnpm-lock.yaml"),
        );
    } catch {
      console.warn(
        "Cannot prove lock change is admin-only. Keeping native build.",
      );
    }
  }
  return classify(name, paths);
}
