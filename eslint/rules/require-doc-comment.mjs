/**
 * Rule `keel/require-doc-comment` (standard CMT-1).
 * Exported functions must be preceded by a JSDoc block (`/** ... *\/`)
 * that explains intent, inputs and outputs.
 */

const FUNCTION_TYPES = new Set(["FunctionDeclaration", "ArrowFunctionExpression", "FunctionExpression"]);

/**
 * Collects the exported function names declared by an export statement.
 * @param {import("estree").ExportNamedDeclaration | import("estree").ExportDefaultDeclaration} node
 * @returns {string[]} names of exported functions (empty when nothing applies)
 */
export function exportedFunctionNames(node) {
  const declaration = node.declaration;
  if (!declaration) return [];
  if (FUNCTION_TYPES.has(declaration.type)) return [declaration.id?.name ?? "default"];
  if (declaration.type !== "VariableDeclaration") return [];
  return declaration.declarations
    .filter((item) => item.init && FUNCTION_TYPES.has(item.init.type))
    .map((item) => item.id.name);
}

/**
 * True when the closest comment before the node is a JSDoc block.
 * @param {import("eslint").SourceCode} sourceCode
 * @param {import("estree").Node} node
 * @returns {boolean}
 */
function hasDocComment(sourceCode, node) {
  const comments = sourceCode.getCommentsBefore(node);
  const last = comments.at(-1);
  return Boolean(last && last.type === "Block" && last.value.startsWith("*") && last.value.trim().length > 1);
}

export default {
  meta: {
    type: "suggestion",
    docs: { description: "Require a JSDoc comment on exported functions." },
    schema: [],
    messages: {
      missing:
        "Exported function '{{name}}' needs a /** JSDoc */ comment explaining why it exists, its inputs and its output. See standards/core/04-comments.md.",
    },
  },
  create(context) {
    const sourceCode = context.sourceCode;
    const check = (node) => {
      const names = exportedFunctionNames(node);
      if (names.length === 0 || hasDocComment(sourceCode, node)) return;
      for (const name of names) context.report({ node, messageId: "missing", data: { name } });
    };
    return { ExportNamedDeclaration: check, ExportDefaultDeclaration: check };
  },
};
