import assert from "node:assert/strict";
import { test } from "node:test";
import { blockReason } from "./config-protect.core.mjs";

test("blocks lint, format and type configs", () => {
  for (const file of [
    "biome.json",
    "/repo/biome.jsonc",
    "eslint.config.js",
    "/repo/eslint.config.mjs",
    "tsconfig.json",
    "tsconfig.node.json",
    "C:\\repo\\tsconfig.json",
  ]) {
    assert.ok(blockReason(file), file);
  }
});

test("allows other files, including look-alikes", () => {
  for (const file of ["app/routes.ts", "package.json", "tsconfig-notes.md", "docs/biome.json.md"]) {
    assert.equal(blockReason(file), null, file);
  }
});

test("the owner's environment switch allows the edit", () => {
  assert.equal(blockReason("biome.json", { CLAUDE_ALLOW_CONFIG_EDIT: "1" }), null);
});
