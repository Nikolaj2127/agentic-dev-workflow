// @ts-check
/** The pure half of `format.mjs`. */

const FORMATTED = /\.(?:ts|tsx|js|mjs|json|css)$/;

/**
 * True for files Biome should format after an edit.
 *
 * @param {unknown} filePath
 * @returns {boolean}
 */
export function shouldFormat(filePath) {
  return typeof filePath === "string" && FORMATTED.test(filePath);
}
