/**
 * Tiny glob matcher (supports `**`, `*`, `?` and `{a,b}`), enough for config globs.
 */

/**
 * Converts a glob into an anchored regular expression.
 * @param {string} glob pattern such as `apps/**\/*.ts`
 * @returns {RegExp}
 */
export function globToRegex(glob) {
  let source = "";
  for (let index = 0; index < glob.length; index += 1) {
    const [token, skip] = translate(glob, index);
    source += token;
    index += skip;
  }
  return new RegExp(`^${source}$`);
}

/**
 * Translates the glob token starting at `index`.
 * @param {string} glob full pattern
 * @param {number} index current position
 * @returns {[string, number]} regex fragment and number of extra chars consumed
 */
function translate(glob, index) {
  const char = glob[index];
  if (glob.startsWith("**/", index)) return ["(?:.*/)?", 2];
  if (glob.startsWith("**", index)) return [".*", 1];
  if (char === "*") return ["[^/]*", 0];
  if (char === "?") return ["[^/]", 0];
  if (char === "{") return braceGroup(glob, index);
  return [char.replace(/[.+^$()|[\]\\]/g, "\\$&"), 0];
}

/**
 * Translates a `{a,b}` group.
 * @param {string} glob full pattern
 * @param {number} index position of `{`
 * @returns {[string, number]}
 */
function braceGroup(glob, index) {
  const end = glob.indexOf("}", index);
  if (end === -1) return ["\\{", 0];
  const options = glob.slice(index + 1, end).split(",").map((part) => globToRegex(part).source.slice(1, -1));
  return [`(?:${options.join("|")})`, end - index];
}

/**
 * True when the path matches at least one glob.
 * @param {string} file repository-relative path
 * @param {string[]} globs patterns
 * @returns {boolean}
 */
export function matchesAny(file, globs) {
  return globs.some((glob) => globToRegex(glob).test(file));
}
