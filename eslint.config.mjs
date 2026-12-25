import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import hooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores([
    ".android-tools/",
    ".pnpm-store/",
    "video-demo/",
    "**/dist*/",
    "**/generated/",
    "**/.wrangler/",
    "app/.expo/",
    "app/artifacts/",
    "app/android/",
    "app/ios/",
    "app/design/",
  ]),
  js.configs.recommended,
  {
    rules: {
      "no-irregular-whitespace": [
        "error",
        { skipJSXText: true, skipTemplates: true },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    languageOptions: { globals: globals.node },
  },
  {
    files: [
      "app/inspect.cjs",
      "app/scripts/{assets,test-auth}.cjs",
      "design/export.cjs",
    ],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["app/{metro,postcss}.config.js"],
    languageOptions: { sourceType: "commonjs" },
  },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [tseslint.configs.recommended],
  },
  {
    files: ["app/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-require-imports": [
        "error",
        { allow: ["\\.(png|json)$"] },
      ],
    },
  },
  {
    files: ["{app,admin}/**/*.{js,ts,tsx}"],
    plugins: { "react-hooks": hooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
);
