import assert from "node:assert/strict";
import { test } from "node:test";
import { blockReason, isSafeUrl, splitCommand } from "./guard.core.mjs";

test("splits on shell separators", () => {
  assert.deepEqual(splitCommand("cd a && b || c; d | e\nf"), ["cd a", "b", "c", "d", "e", "f"]);
});

test("blocks drizzle-kit push anywhere in the command", () => {
  assert.ok(blockReason("cd x && npx drizzle-kit push"));
  assert.equal(blockReason("npx drizzle-kit generate"), null);
});

test("blocks a migration against a remote or prod URL", () => {
  assert.ok(blockReason("DATABASE_URL=postgres://u:p@db.neon.tech/x npm run db:migrate"));
  assert.ok(blockReason("DATABASE_URL=postgres://u:p@localhost/prod_copy npm run db:migrate"));
  assert.ok(blockReason('$env:DATABASE_URL = "postgres://u:p@db.neon.tech/x"\nnpm run db:migrate'));
});

test("allows a migration against localhost", () => {
  const local = "DATABASE_URL=postgres://u:p@127.0.0.1:5432/x npm run db:migrate";
  assert.equal(blockReason(local), null);
  assert.equal(blockReason("npm run db:migrate", {}), null);
});

test("falls back to the environment URL", () => {
  assert.ok(blockReason("npm run db:migrate", { DATABASE_URL: "postgres://u:p@db.neon.tech/x" }));
});

test("isSafeUrl", () => {
  assert.equal(isSafeUrl("postgres://ci:ci@localhost:5432/ci"), true);
  assert.equal(isSafeUrl("postgres://ci:ci@evil.com/localhost"), false);
});
