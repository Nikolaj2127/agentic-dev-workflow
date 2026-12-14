// @ts-check
/**
 * The pure half of `config-protect.mjs`: decides whether a file is a lint,
 * format or type-check config that an agent must not loosen on its own.
 */

const PROTECTED = [
  /^biome\.jsonc?$/,
  /^eslint\.config\.[cm]?[jt]s$/,
  /^\.eslintrc(\.[a-z]+)?$/,
  /^tsconfig(\.[\w-]+)?\.json$/,
];

/**
 * The reason to block an edit of `filePath`, or null to allow it.
 *
 * @param {string} filePath
 * @param {Record<string, string | undefined>} env
 * @returns {string | null}
 */
export function blockReason(filePath, env = {}) {
  if (env.CLAUDE_ALLOW_CONFIG_EDIT === "1") return null;
  const name = filePath.replace(/\\/g, "/").split("/").pop() ?? "";
  if (!PROTECTED.some((pattern) => pattern.test(name))) return null;
  return `${name} is protected: fix the code, not the lint or type config. If the config really must change, ask the owner, who starts the session with CLAUDE_ALLOW_CONFIG_EDIT=1.`;
}
