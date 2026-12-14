#!/usr/bin/env node
// @ts-check
/// <reference types="node" />
/**
 * PreToolUse guard for Write, Edit and MultiEdit. Exits 2 with a reason on
 * stderr to block an edit of biome, eslint or tsconfig files, so an agent
 * cannot turn CI green by loosening a check. Fails open on unreadable input.
 */
import { readFileSync } from "node:fs";
import { blockReason } from "./config-protect.core.mjs";

try {
  const call = JSON.parse(readFileSync(0, "utf8"));
  const filePath = call?.tool_input?.file_path;
  if (typeof filePath === "string") {
    const reason = blockReason(filePath, process.env);
    if (reason) {
      process.stderr.write(`${reason}\n`);
      process.exit(2);
    }
  }
} catch {
  // Fail open.
}
