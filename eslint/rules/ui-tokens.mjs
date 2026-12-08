/**
 * Keeps feature screens on the shared components and the design tokens (UI-3): no raw form
 * controls, no literal colours, no Tailwind palette colours and no arbitrary values.
 */

const RAW_CONTROLS = new Set(["button", "input", "select", "textarea"]);
const PALETTE = "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|black|white";
const PREFIXES = "bg|text|border|ring|fill|stroke|from|via|to|outline|divide|decoration|shadow|caret|placeholder|accent";
const PROBLEMS = [
  { id: "literalColour", pattern: /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch|hwb)\(/i },
  { id: "paletteColour", pattern: new RegExp(`(?:^|[\\s:])(?:${PREFIXES})-(?:${PALETTE})(?:-\\d{2,3})?(?:/\\d+)?(?=$|\\s)`) },
  { id: "arbitraryValue", pattern: /(?:^|[\s:])[a-z-]+-\[[^\]\s]+\]/ },
];

/**
 * Lists the static strings of an expression: literals, template parts and call or logical operands.
 * @param {any} node expression
 * @returns {{ node: any, text: string }[]}
 */
function staticStrings(node) {
  if (node == null) return [];
  if (node.type === "Literal" && typeof node.value === "string") return [{ node, text: node.value }];
  if (node.type === "TemplateLiteral") return [...node.quasis.map((quasi) => ({ node: quasi, text: quasi.value.cooked ?? "" })), ...node.expressions.flatMap(staticStrings)];
  if (node.type === "JSXExpressionContainer") return staticStrings(node.expression);
  if (node.type === "CallExpression") return node.arguments.flatMap(staticStrings);
  if (node.type === "ArrayExpression") return node.elements.flatMap(staticStrings);
  if (node.type === "ConditionalExpression") return [node.consequent, node.alternate].flatMap(staticStrings);
  if (node.type === "LogicalExpression" || node.type === "BinaryExpression") return [node.left, node.right].flatMap(staticStrings);
  if (node.type === "ObjectExpression") return node.properties.flatMap((property) => staticStrings(property.value));
  return [];
}

/**
 * Finds the first design token problem in a class name or style string.
 * @param {string} text static text
 * @returns {string | undefined} message id
 */
export function tokenProblem(text) {
  return PROBLEMS.find(({ pattern }) => pattern.test(text))?.id;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Feature screens use shared components and design tokens only (UI-3)." },
    schema: [],
    messages: {
      rawControl: "Use the shared component from shared/ui instead of a raw <{{name}}> (UI-3).",
      literalColour: "Use a design token (var(--token) or a token utility) instead of a literal colour (UI-2, UI-3).",
      paletteColour: "Use a token utility (bg-surface, text-ink, bg-brand) instead of a Tailwind palette colour (UI-2, UI-3).",
      arbitraryValue: "Use a token or a shared component instead of an arbitrary Tailwind value (UI-2, UI-3).",
    },
  },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (node.name.type === "JSXIdentifier" && RAW_CONTROLS.has(node.name.name)) context.report({ node, messageId: "rawControl", data: { name: node.name.name } });
      },
      JSXAttribute(node) {
        if (node.name.type !== "JSXIdentifier" || !["className", "class", "style"].includes(node.name.name)) return;
        for (const { node: target, text } of staticStrings(node.value)) {
          const messageId = tokenProblem(text);
          if (messageId !== undefined) context.report({ node: target, messageId });
        }
      },
    };
  },
};
