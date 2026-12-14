import assert from "node:assert/strict";
import { test } from "node:test";
import { rewriteGateCommand, summarize } from "./quiet-gate.core.mjs";

test("wraps gate commands only", () => {
  assert.match(rewriteGateCommand("npm test -- --run", "/h.mjs") ?? "", /run -- npm test/);
  assert.ok(rewriteGateCommand("npx biome ci .", "/h.mjs"));
  assert.equal(rewriteGateCommand("npm run db:migrate", "/h.mjs"), null);
  assert.equal(rewriteGateCommand("npm test | cat", "/h.mjs"), null);
});

test("a failing run comes back whole", () => {
  const out = Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n");
  assert.ok(summarize(out, 1, "/log").includes("line 0"));
});

test("a long passing run collapses", () => {
  const out = `${Array.from({ length: 100 }, (_, i) => `line ${i}`).join("\n")}\nTests 5 passed`;
  const text = summarize(out, 0, "/log");
  assert.ok(text.includes("Tests 5 passed"));
  assert.ok(!text.includes("line 0\n"));
});
