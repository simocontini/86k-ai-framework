/**
 * Builds the installation plan: every file the framework adds to a project.
 *
 * Kinds:
 *   managed  — owned by the framework, rewritten by `86k sync`, hash-checked by `86k-check adapters`
 *   owned    — created once from a template, then owned by the project (never overwritten without --force)
 *   json     — JSON keys merged into an existing file (e.g. .claude/settings.json)
 *   pointer  — a first line ensured at the top of a file the project owns (e.g. replit.md)
 */
import fs from "node:fs";
import path from "node:path";
import { claudeSettingsFragment, copilotInstructions, cursorRule, REPLIT_POINTER, skillDirsFor } from "./adapters.mjs";
import { listFiles, readText } from "./files.mjs";

const PATH_REWRITES = [
  [/(^|[\s`(])docs\/methodology\//g, "$1.framework/methodology/"],
  [/(^|[\s`(])standards\//g, "$1.framework/standards/"],
  [/(^|[\s`(])templates\/adr\//g, "$1.framework/templates/adr/"],
];
const PACKAGE_NAME = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;

/**
 * Rewrites framework-relative paths so they point to the vendored copy in `.framework/`.
 * @param {string} text skill or doc content
 * @returns {string}
 */
export function rewriteFrameworkPaths(text) {
  return PATH_REWRITES.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text);
}

/**
 * Replaces `{{KEY}}` placeholders.
 * @param {string} text template text
 * @param {Record<string, string>} values placeholder values
 * @returns {string}
 */
export function render(text, values) {
  return text.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => values[key] ?? match);
}

/**
 * Vendored rules and methodology (managed).
 * @param {string} frameworkRoot framework package root
 * @returns {{ kind: "managed", path: string, content: string }[]}
 */
function vendoredEntries(frameworkRoot) {
  const sources = [
    ["standards", ".framework/standards"],
    ["docs/methodology", ".framework/methodology"],
    ["templates/adr", ".framework/templates/adr"],
  ];
  return sources.flatMap(([from, to]) =>
    listFiles(path.join(frameworkRoot, from)).map((file) => ({
      kind: "managed",
      path: `${to}/${file}`,
      content: fs.readFileSync(path.join(frameworkRoot, from, file), "utf8"),
    })),
  );
}

/**
 * Skills copied into every skill directory the selected tools read (managed).
 * @param {string} frameworkRoot framework package root
 * @param {string[]} tools selected tools
 * @returns {{ kind: "managed", path: string, content: string }[]}
 */
function skillEntries(frameworkRoot, tools) {
  const files = listFiles(path.join(frameworkRoot, "skills"));
  return skillDirsFor(tools).flatMap((dir) =>
    files.map((file) => ({
      kind: "managed",
      path: `${dir}/${file}`,
      content: rewriteFrameworkPaths(fs.readFileSync(path.join(frameworkRoot, "skills", file), "utf8")),
    })),
  );
}

/**
 * Files created once from templates (owned by the project afterwards).
 * @param {{ frameworkRoot: string, tools: string[], gates: boolean, values: Record<string, string> }} context
 * @returns {{ kind: "owned", path: string, content: string }[]}
 */
function ownedEntries({ frameworkRoot, tools, gates, values }) {
  const template = (file) => render(fs.readFileSync(path.join(frameworkRoot, "templates", file), "utf8"), values);
  const entries = [
    ["AGENTS.md", "AGENTS.md"],
    ["CHANGELOG.md", "CHANGELOG.md"],
    ["docs/glossary.md", "docs/glossary.md"],
    [".github/pull_request_template.md", "github/pull_request_template.md"],
  ];
  if (tools.includes("claude")) entries.push(["CLAUDE.md", "CLAUDE.md"]);
  if (gates) {
    entries.push(
      ["eslint.config.mjs", "eslint.config.mjs"],
      [".framework/config.json", "framework/config.json"],
      [".framework/approved-dependencies.json", "framework/approved-dependencies.json"],
      [".framework/action-pins.json", "framework/action-pins.json"],
      [".github/workflows/ci.yml", "github/workflows/ci.yml"],
      [".github/CODEOWNERS", "github/CODEOWNERS"],
    );
  }
  return entries.map(([target, source]) => ({ kind: "owned", path: target, content: template(source) }));
}

/**
 * Files of the selected blueprints (owned; a `.tpl` suffix is stripped so that template
 * manifests such as `package.json.tpl` are not mistaken for the framework's own).
 * A manifest can mark reference files and directories as removable.
 * @param {string} frameworkRoot framework package root
 * @param {string[]} blueprints selected blueprint names
 * @param {Record<string, string>} values placeholder values
 * @returns {{ kind: "owned", path: string, content: string, blueprint: string, removable: boolean, mergeManifest: boolean }[]}
 */
function blueprintEntries(frameworkRoot, blueprints, values) {
  return blueprints.flatMap((name) => {
    const blueprintRoot = path.join(frameworkRoot, "blueprints", name);
    const root = path.join(blueprintRoot, "files");
    const manifest = JSON.parse(fs.readFileSync(path.join(blueprintRoot, "blueprint.json"), "utf8"));
    const removable = Object.values(manifest.removable ?? {}).flat();
    return listFiles(root).map((file) => {
      const target = file.replace(/\.tpl$/, "");
      return {
        kind: "owned",
        path: target,
        content: render(fs.readFileSync(path.join(root, file), "utf8"), values),
        blueprint: name,
        mergeManifest: path.posix.basename(target) === "package.json",
        removable: removable.some((entry) => entry === target || (entry.endsWith("/") && target.startsWith(entry))),
      };
    });
  });
}

/**
 * Tool-specific adapters.
 * @param {{ projectRoot: string, tools: string[], agentsMd: string }} context
 * @returns {object[]}
 */
function toolEntries({ tools, agentsMd }) {
  const entries = [];
  if (tools.includes("claude")) entries.push({ kind: "json", path: ".claude/settings.json", fragment: claudeSettingsFragment() });
  if (tools.includes("cursor")) entries.push({ kind: "managed", path: ".cursor/rules/86k-framework.mdc", content: cursorRule() });
  if (tools.includes("copilot")) entries.push({ kind: "managed", path: ".github/copilot-instructions.md", content: copilotInstructions(agentsMd) });
  if (tools.includes("replit")) entries.push({ kind: "pointer", path: "replit.md", line: REPLIT_POINTER });
  return entries;
}

/**
 * Derives a private workspace scope from a project name or a directory name.
 * @param {string} name project name
 * @returns {string} package-safe scope without the leading @
 */
function toWorkspaceScope(name) {
  const leaf = name.slice(name.lastIndexOf("/") + 1);
  return leaf.toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[._-]+|[._-]+$/g, "").slice(0, 120) || "86k-project";
}

/**
 * Builds the full plan for a project.
 * @param {{ frameworkRoot: string, projectRoot: string, tools: string[], profile: string, gates: boolean, blueprints?: string[], version: string }} options
 * @returns {object[]} plan entries
 */
export function buildPlan({ frameworkRoot, projectRoot, tools, profile, gates, blueprints = [], version }) {
  const manifest = JSON.parse(readText(path.join(projectRoot, "package.json")) ?? "{}");
  const name = typeof manifest?.name === "string" ? manifest.name : path.basename(projectRoot);
  const scope = toWorkspaceScope(name);
  const projectName = PACKAGE_NAME.test(name) ? name : scope;
  const values = { PROJECT_NAME: projectName, PROJECT_SCOPE: scope, PROFILE: profile, FRAMEWORK_VERSION: version };
  const owned = [...blueprintEntries(frameworkRoot, blueprints, values), ...ownedEntries({ frameworkRoot, tools, gates, values })];
  const agentsMd = readText(path.join(projectRoot, "AGENTS.md")) ?? owned.find((entry) => entry.path === "AGENTS.md").content;
  return [...owned, ...vendoredEntries(frameworkRoot), ...skillEntries(frameworkRoot, tools), ...toolEntries({ projectRoot, tools, agentsMd })];
}
