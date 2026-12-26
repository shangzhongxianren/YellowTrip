import { test } from "node:test";
import assert from "node:assert/strict";
import { languageCode, variants, translate } from "./languages.ts";
import { splitText } from "./translations.ts";
test("App locale matching is case-insensitive and preserves scripts", () => {
  assert.equal(languageCode("EN-us"), "en-us");
  assert.deepEqual(variants("zh-TW"), ["zh-tw", "zh-hant", "zh"]);
  assert.deepEqual(variants("zh-Hans-CN"), ["zh-hans-cn", "zh-hans", "zh"]);
  assert.throws(() => languageCode("not_a_language"));
});
test("long text retains surrogate pairs and invalid AI output fails closed", async () => {
  const paragraphs = "🚲".repeat(1001);
  assert.deepEqual(splitText(paragraphs), ["🚲".repeat(1000), "🚲"]);
  await assert.rejects(translate({ run: async () => ({}) }, "en", "深圳"));
});
