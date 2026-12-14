// @ts-check
/**
 * The pure half of `quiet-gate.mjs`: which commands it wraps, and what a
 * wrapped command shows Claude.
 *
 * The list is the gate commands `.claude/settings.json` already allows. The hook
 * approves the rewritten command, so a command outside the allowlist must never
 * match here: that would skip a permission prompt the user would otherwise see.
 */

const GATE = new RegExp(
  "^(?:" +
    [
      "npm test",
      "npm run (?:typecheck|lint|check|build|test:e2e)",
      "npx vitest",
      "npx tsc",
      "npx eslint",
      "npx biome",
    ].join("|") +
    ")(?:\\s|$)",
);

/** Pipes, redirects, chains, substitutions, background jobs and newlines. */
const SHELL_SYNTAX = /[|&;<>`\n]|\$\(/;

/**
 * The wrapped command for a gate command, or null to leave the command alone.
 * A pipe or redirect means Claude already chose how to read the output, which
 * is also the way to opt out: `npm test 2>&1 | cat`.
 *
 * @param {string} command
 * @param {string} hookPath absolute path of quiet-gate.mjs
 * @returns {string | null}
 */
export function rewriteGateCommand(command, hookPath) {
  const trimmed = command.trim();
  if (SHELL_SYNTAX.test(trimmed) || !GATE.test(trimmed)) return null;
  return `node "${hookPath}" run -- ${trimmed}`;
}

/** A passing run at or under this many lines is shown unchanged. */
const SHORT = 40;
/** How many matching lines a collapsed passing run keeps. */
const KEEP_AT_MOST = 25;

/**
 * Lines worth keeping from a passing run: Vitest's and Playwright's totals,
 * Vite's build line and `(!)` warnings, and any warning
 * or skip.
 */
const SUMMARY_LINE =
  /Test Files|^\s*Tests\s|Duration|All files|Statements\s*:|Branches\s*:|Functions\s*:|Lines\s*:|\b\d+ (?:passed|skipped|flaky)\b|\bwarning\b|\bskipped\b|\btodo\b|\(!\)|built in/i;

/**
 * What Claude sees of a finished command. A failure comes back whole, because
 * the reason a test failed is the one thing this hook must never hide; a long
 * success collapses to its summary lines plus the path of the full log.
 *
 * @param {string} output stdout and stderr, interleaved
 * @param {number} exitCode
 * @param {string} logPath
 * @returns {string}
 */
export function summarize(output, exitCode, logPath) {
  const text = output.replace(/\n+$/, "");
  if (exitCode !== 0) return `${text}\n[quiet-gate] exit ${exitCode}; full log: ${logPath}`;

  const all = text.split("\n");
  if (all.length <= SHORT) return text;

  const kept = all.filter((line) => SUMMARY_LINE.test(line)).slice(0, KEEP_AT_MOST);
  const tail = all.slice(-3).filter((line) => !kept.includes(line));
  return [
    `[quiet-gate] passed; showing ${kept.length + tail.length} of ${all.length} lines.`,
    ...kept,
    ...tail,
    `[quiet-gate] full log: ${logPath} (grep it, e.g. for one file's uncovered lines)`,
  ].join("\n");
}
