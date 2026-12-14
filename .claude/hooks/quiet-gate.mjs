#!/usr/bin/env node
// @ts-check
/// <reference types="node" />
/**
 * Shortens a passing gate command's output before Claude reads it.
 *
 * Two modes in one file:
 *
 * - As a PreToolUse hook on Bash (no arguments), it reads the tool call from
 *   stdin and, for a gate command (`quiet-gate.core.mjs` lists them), rewrites
 *   it to `node "<this file>" run -- <command>` and approves it.
 * - As `run -- <command...>`, it runs the command, writes everything to a log
 *   file, and prints what `summarize` keeps: all of a failing run, the summary
 *   lines of a passing one.
 *
 * A green test run can print hundreds of lines; Claude needs the totals.
 * Set `QUIET_GATE=off` to turn the hook off for a session, or add a pipe
 * (`npm test 2>&1 | cat`) to see one command's full output.
 *
 * The hook fails open: unreadable input leaves the command unchanged.
 */
import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { rewriteGateCommand, summarize } from "./quiet-gate.core.mjs";

const self = fileURLToPath(import.meta.url).replaceAll("\\", "/");

if (process.argv[2] === "run") {
  runCommand(process.argv.slice(process.argv.indexOf("--") + 1));
} else {
  rewriteHook();
}

function rewriteHook() {
  if (process.env.QUIET_GATE === "off") return;
  /** @type {{ tool_input?: { command?: unknown } }} */
  let call;
  try {
    call = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return;
  }
  const command = call.tool_input?.command;
  if (typeof command !== "string") return;
  const rewritten = rewriteGateCommand(command, self);
  if (!rewritten) return;
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "allow",
        permissionDecisionReason: "gate command; quiet-gate shortens its output when it passes",
        updatedInput: { ...call.tool_input, command: rewritten },
      },
    }),
  );
}

/** @param {string[]} argv */
function runCommand(argv) {
  const [command, ...args] = argv;
  const dir = join(tmpdir(), "quiet-gate");
  mkdirSync(dir, { recursive: true });
  const slug = argv
    .join("-")
    .replace(/[^\w.-]+/g, "_")
    .slice(0, 60);
  const logPath = join(dir, `${Date.now()}-${slug}.log`);
  const log = createWriteStream(logPath);

  // Windows resolves `npm` to `npm.cmd`, which only a shell runs.
  const windows = process.platform === "win32";
  const child = windows
    ? spawn([command, ...args].map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" "), { shell: true })
    : spawn(command, args);

  /** @type {Buffer[]} */
  const chunks = [];
  /** @param {Buffer} chunk */
  const collect = (chunk) => {
    chunks.push(chunk);
    log.write(chunk);
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);

  for (const signal of /** @type {const} */ (["SIGINT", "SIGTERM"])) {
    process.on(signal, () => child.kill(signal));
  }

  child.on("error", (error) => {
    process.stdout.write(`[quiet-gate] could not start ${command}: ${error.message}\n`);
    process.exit(127);
  });

  child.on("close", (code, signal) => {
    const exitCode = code ?? (signal ? 1 : 0);
    log.end(() => {
      const output = Buffer.concat(chunks).toString("utf8");
      process.stdout.write(`${summarize(output, exitCode, logPath)}\n`);
      process.exit(exitCode);
    });
  });
}
