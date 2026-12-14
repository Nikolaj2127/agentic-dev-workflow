#!/usr/bin/env node
// @ts-check
/// <reference types="node" />
/**
 * PreToolUse guard for Bash. Exits 2 with a reason on stderr to block.
 *
 * Why a hook and not only deny rules: a deny rule such as
 * `Bash(npx drizzle-kit push*)` matches only the start of a command line. It
 * does not see `cd x && npx drizzle-kit push`, and it cannot look at the
 * DATABASE_URL a migration will use. This hook splits the command on
 * `&&`, `||`, `;`, `|` and newlines and checks every part.
 *
 * It blocks `drizzle-kit push`, and `drizzle-kit migrate` or
 * `npm run db:migrate` when the DATABASE_URL is not localhost or 127.0.0.1,
 * or contains "prod". It fails open on unreadable input.
 */
import { readFileSync } from "node:fs";
import { blockReason } from "./guard.core.mjs";

try {
  const call = JSON.parse(readFileSync(0, "utf8"));
  const command = call?.tool_input?.command;
  if (typeof command === "string") {
    const reason = blockReason(command, process.env);
    if (reason) {
      process.stderr.write(`${reason}\n`);
      process.exit(2);
    }
  }
} catch {
  // Fail open.
}
