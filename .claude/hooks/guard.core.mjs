// @ts-check
/**
 * The pure half of `guard.mjs`: decides whether a Bash command touches a
 * database it must not.
 */

/**
 * Splits a command into the parts a shell would run one after another.
 *
 * @param {string} command
 * @returns {string[]}
 */
export function splitCommand(command) {
  return command
    .split(/&&|\|\||;|\||\n/)
    .map((part) => part.trim())
    .filter(Boolean);
}

const URL_ASSIGNMENT = /\bDATABASE_URL(?:_UNPOOLED)?\s*=\s*("[^"]*"|'[^']*'|\S+)/g;

/**
 * True when the URL points at localhost or 127.0.0.1 and does not contain "prod".
 *
 * @param {string} url
 * @returns {boolean}
 */
export function isSafeUrl(url) {
  const value = url.replace(/^["']|["']$/g, "");
  if (/prod/i.test(value)) return false;
  return /^postgres(?:ql)?:\/\/(?:[^/@]*@)?(?:localhost|127\.0\.0\.1)(?::\d+)?(?:\/|\?|$)/i.test(
    value,
  );
}

/**
 * The reason to block a command, or null to allow it.
 *
 * @param {string} command
 * @param {Record<string, string | undefined>} env used when the command sets no URL itself
 * @returns {string | null}
 */
export function blockReason(command, env = {}) {
  const parts = splitCommand(command);
  if (parts.some((part) => /\bdrizzle-kit\s+push\b/.test(part))) {
    return "drizzle-kit push is blocked. Generate a migration with `npm run db:generate` instead.";
  }
  const migrates = parts.some((part) =>
    /\bdrizzle-kit\s+migrate\b|\bnpm\s+run\s+db:migrate\b/.test(part),
  );
  if (!migrates) return null;

  const assigned = [...command.matchAll(URL_ASSIGNMENT)].map((match) => match[1]);
  const urls = assigned.length
    ? assigned
    : [env.DATABASE_URL_UNPOOLED, env.DATABASE_URL].filter((url) => url);
  const unsafe = urls.find((url) => !isSafeUrl(String(url)));
  return unsafe === undefined
    ? null
    : "Migration blocked: DATABASE_URL is not localhost or 127.0.0.1, or it contains 'prod'. Run non-local migrations yourself (docs/beta-deploy.md).";
}
