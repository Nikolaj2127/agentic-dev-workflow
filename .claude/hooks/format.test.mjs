import assert from "node:assert/strict";
import { test } from "node:test";
import { shouldFormat } from "./format.core.mjs";

test("formats the listed extensions", () => {
  for (const ext of ["ts", "tsx", "js", "mjs", "json", "css"]) {
    assert.equal(shouldFormat(`app/a.${ext}`), true);
  }
});

test("skips other files and bad input", () => {
  assert.equal(shouldFormat("README.md"), false);
  assert.equal(shouldFormat(undefined), false);
});
