/** Enforces the one-way dependency map for canonical ts-fullstack workspace layers. */
import { workspaceFile, workspaceTarget } from "../workspace-layers.mjs";

const RUNTIME = {
  "api-routes": ["api-middleware", "api-services", "api-domain", "contracts"],
  "api-middleware": ["api-config", "api-domain", "contracts"],
  "api-services": ["api-repositories", "api-domain", "domain-shared"],
  "api-domain": ["domain-shared"],
  "api-repositories": ["api-domain", "api-config", "db"],
  "api-config": [],
  "web-app": ["web-feature-entry", "web-feature-domain", "web-feature-hooks", "web-feature-components", "web-feature-page", "web-shared-ui", "web-shared-lib"],
  "web-feature-entry": ["web-feature-page"],
  "web-feature-domain": ["domain-shared", "web-shared-lib"],
  "web-feature-hooks": ["web-feature-domain", "web-shared-api", "web-shared-lib", "contracts"],
  "web-feature-components": ["web-shared-ui", "web-shared-lib"],
  "web-feature-page": ["web-feature-hooks", "web-feature-components", "web-shared-ui", "web-shared-lib"],
  "web-shared-api": ["contracts", "web-shared-lib"],
  "web-shared-ui": ["web-shared-lib"],
  "web-shared-lib": ["domain-shared"],
  "domain-shared": [],
  db: [],
  contracts: [],
  "api-spec": [],
};

const APPLICATION_TYPES = {
  "web-feature-domain": ["contracts"],
  "web-feature-components": ["web-feature-domain", "contracts"],
  "web-feature-page": ["contracts"],
};

const ROUTE_TEST = /\.(?:test|spec)\.[cm]?[jt]sx?$/u;

/**
 * Checks an import against the policy, keeping feature internals local to that feature.
 * @param {import("../workspace-layers.mjs").WorkspaceFile} source importing file
 * @param {import("../workspace-layers.mjs").WorkspaceFile} target imported file
 * @param {boolean} typeOnly wholly erased TypeScript import
 * @returns {boolean}
 */
function permitted(source, target, typeOnly) {
  if (source.root !== target.root) return false;
  if (source.feature && target.feature && source.feature !== target.feature) return false;
  if (source.layer === target.layer || RUNTIME[source.layer].includes(target.layer)) return true;
  if (source.layer === "api-routes" && target.layer === "api-repositories") return ROUTE_TEST.test(source.filename);
  if (!typeOnly) return false;
  if (!source.app && !target.app) return true;
  return APPLICATION_TYPES[source.layer]?.includes(target.layer) ?? false;
}

/**
 * Reads a literal module specifier from static imports and literal dynamic imports.
 * @param {any} node module specifier
 * @returns {string | undefined}
 */
function moduleName(node) {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type === "TemplateLiteral" && node.expressions.length === 0) return node.quasis[0].value.cooked;
  return undefined;
}

/**
 * Finds the actual module file when the TypeScript parser exposes its program.
 * @param {import("eslint").SourceCode} sourceCode ESLint source and parser services
 * @param {any} node module specifier
 * @returns {string | undefined}
 */
function typedTarget(sourceCode, node) {
  const { program, esTreeNodeToTSNodeMap } = sourceCode.parserServices;
  if (!program || !esTreeNodeToTSNodeMap?.has(node)) return undefined;
  const symbol = program.getTypeChecker().getSymbolAtLocation(esTreeNodeToTSNodeMap.get(node));
  return symbol?.declarations?.[0]?.getSourceFile().fileName;
}

export default {
  meta: {
    type: "problem",
    docs: { description: "Enforce the ts-fullstack workspace layer dependency map." },
    schema: [],
    messages: {
      forbidden: "The {{source}} layer cannot import {{target}} through '{{specifier}}'. See standards/core/01-architecture.md.",
    },
  },
  create(context) {
    const source = workspaceFile(context.physicalFilename);
    if (!source || !Object.hasOwn(RUNTIME, source.layer)) return {};
    const inspect = (node, typeOnly = false) => {
      const specifier = moduleName(node);
      if (!specifier) return;
      const target = workspaceTarget(source, specifier, typedTarget(context.sourceCode, node));
      if (!target || permitted(source, target, typeOnly)) return;
      context.report({ node, messageId: "forbidden", data: { source: source.layer, target: target.layer, specifier } });
    };
    const checkImport = (node) => inspect(node.source, node.importKind === "type" || node.exportKind === "type");
    return {
      ImportDeclaration: checkImport,
      ExportNamedDeclaration: checkImport,
      ExportAllDeclaration: checkImport,
      ImportExpression: (node) => inspect(node.source),
      TSImportType: (node) => inspect(node.argument?.literal ?? node.source?.literal, true),
      TSImportEqualsDeclaration: (node) => inspect(node.moduleReference.expression, node.importKind === "type"),
      'CallExpression[callee.type="Identifier"][callee.name="require"]': (node) => inspect(node.arguments[0]),
    };
  },
};
