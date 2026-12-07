/**
 * Rule `86k/filename-case` (standard NAM-F1).
 * Every dot-separated segment of a file name must be kebab-case.
 * The first segment of a `.tsx`/`.jsx` file may be PascalCase (React components).
 */
import path from "node:path";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const COMPONENT_EXTENSIONS = new Set([".tsx", ".jsx"]);

/**
 * Returns the invalid segment of a file name, or null when the name is valid.
 * @param {string} filename absolute or relative path of the linted file
 * @returns {string | null}
 */
export function findInvalidSegment(filename) {
  const extension = path.extname(filename);
  const segments = path.basename(filename, extension).split(".");
  const allowsPascal = COMPONENT_EXTENSIONS.has(extension);
  for (const [index, segment] of segments.entries()) {
    const isPascalComponent = allowsPascal && index === 0 && PASCAL.test(segment);
    if (!KEBAB.test(segment) && !isPascalComponent) return segment;
  }
  return null;
}

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Enforce kebab-case file names (PascalCase allowed for components)." },
    schema: [],
    messages: {
      invalid:
        "File name segment '{{segment}}' must be kebab-case (components in .tsx/.jsx may be PascalCase). See standards/core/02-naming.md.",
    },
  },
  create(context) {
    return {
      Program(node) {
        const segment = findInvalidSegment(context.filename);
        if (segment !== null) context.report({ node, messageId: "invalid", data: { segment } });
      },
    };
  },
};
