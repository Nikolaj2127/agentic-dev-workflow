#!/usr/bin/env node
// @ts-check
/// <reference types="node" />
/**
 * PostToolUse hook for Write and Edit: formats the edited file with Biome.
 * It never fails the tool: every error is swallowed and the exit code is 0.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { shouldFormat } from "./format.core.mjs";

try {
  const call = JSON.parse(readFileSync(0, "utf8"));
  const file = call?.tool_input?.file_path;
  if (shouldFormat(file)) {
    spawnSync("npx", ["biome", "format", "--write", file], {
      stdio: "ignore",
      shell: process.platform === "win32",
      timeout: 25000,
    });
  }
} catch {
  // Never fail the tool.
}
process.exit(0);
