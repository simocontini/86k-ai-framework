/**
 * Rule `86k/filename-case` (standard NAM-F1).
 * Every dot-separated segment of a file name must be kebab-case, with two React conventions:
 * - the first segment may be PascalCase in `.tsx`/`.jsx` files (components) and in their
 *   test/spec/stories companions (`AppShell.test.ts`);
 * - the first segment may be `useCamelCase` (hooks: `useEmployeesPage.ts`).
 */
import path from "node:path";

const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const HOOK = /^use[A-Z][A-Za-z0-9]*$/;
const COMPONENT_EXTENSIONS = new Set([".tsx", ".jsx"]);
const COMPANION_SEGMENTS = new Set(["test", "spec", "stories"]);

/**
 * Returns the invalid segment of a file name, or null when the name is valid.
 * @param {string} filename absolute or relative path of the linted file
 * @returns {string | null}
 */
export function findInvalidSegment(filename) {
  const extension = path.extname(filename);
  const segments = path.basename(filename, extension).split(".");
  const allowsPascal = COMPONENT_EXTENSIONS.has(extension) || segments.some((segment) => COMPANION_SEGMENTS.has(segment));
  for (const [index, segment] of segments.entries()) {
    const isReactName = index === 0 && ((allowsPascal && PASCAL.test(segment)) || HOOK.test(segment));
    if (!KEBAB.test(segment) && !isReactName) return segment;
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
