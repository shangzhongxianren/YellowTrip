const {
  withDangerousMod,
  withMainApplication,
} = require("expo/config-plugins");
const { copyFileSync, mkdirSync } = require("node:fs");
const { join } = require("node:path");
module.exports = (config) => {
  config = withDangerousMod(config, [
    "android",
    async (mod) => {
      const { platformProjectRoot, projectRoot } = mod.modRequest;
      const dest = join(
        platformProjectRoot,
        "app/src/main/java/com/yellowtrip/launch",
      );
      mkdirSync(dest, { recursive: true });
      copyFileSync(
        join(projectRoot, "native/LaunchOverlayPackage.java"),
        join(dest, "LaunchOverlayPackage.java"),
      );
      return mod;
    },
  ]);
  return withMainApplication(config, (mod) => {
    const anchor = "PackageList(this).packages.apply {";
    const register = "add(com.yellowtrip.launch.LaunchOverlayPackage())";
    if (!mod.modResults.contents.includes(anchor))
      throw new Error("Android package registration point missing");
    if (!mod.modResults.contents.includes(register))
      mod.modResults.contents = mod.modResults.contents.replace(
        anchor,
        anchor + "\n              " + register,
      );
    return mod;
  });
};
