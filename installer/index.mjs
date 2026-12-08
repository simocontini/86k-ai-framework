/**
 * Installer entry points shared by `keel init`, `keel sync` and `keel-check adapters`.
 */
import fs from "node:fs";
import path from "node:path";
import { TOOLS } from "./adapters.mjs";
import { applyPlan, LOCK_FILE, verifyPlan } from "./apply.mjs";
import { readText } from "./files.mjs";
import { buildPlan } from "./plan.mjs";

export const FRAMEWORK_ROOT = path.resolve(import.meta.dirname, "..");
export const FRAMEWORK_VERSION = JSON.parse(fs.readFileSync(path.join(FRAMEWORK_ROOT, "package.json"), "utf8")).version;
export const PROFILES = fs.readdirSync(path.join(FRAMEWORK_ROOT, "standards/profiles"));
export const BLUEPRINTS = fs.readdirSync(path.join(FRAMEWORK_ROOT, "blueprints")).filter((name) => fs.existsSync(path.join(FRAMEWORK_ROOT, "blueprints", name, "blueprint.json")));

/**
 * Lists blueprints with their description.
 * @returns {{ name: string, description: string }[]}
 */
export function listBlueprints() {
  return BLUEPRINTS.map((name) => ({ name, description: JSON.parse(fs.readFileSync(path.join(FRAMEWORK_ROOT, "blueprints", name, "blueprint.json"), "utf8")).description }));
}

/**
 * Validates and normalizes installation options.
 * @param {{ tools?: string[], profile?: string, gates?: boolean, blueprints?: string[] }} options raw options
 * @returns {{ tools: string[], profile: string, gates: boolean, blueprints: string[] }}
 */
export function normalizeOptions({ tools = TOOLS, profile = "ts-fullstack", gates = true, blueprints = [] }) {
  const unknownTools = tools.filter((tool) => !TOOLS.includes(tool));
  if (unknownTools.length > 0) throw new Error(`Unknown tool(s): ${unknownTools.join(", ")}. Known: ${TOOLS.join(", ")}`);
  if (!PROFILES.includes(profile)) throw new Error(`Unknown profile '${profile}'. Known: ${PROFILES.join(", ")}`);
  const unknownBlueprints = blueprints.filter((name) => !BLUEPRINTS.includes(name));
  if (unknownBlueprints.length > 0) throw new Error(`Unknown blueprint(s): ${unknownBlueprints.join(", ")}. Known: ${BLUEPRINTS.join(", ")}`);
  return { tools: [...tools].sort(), profile, gates, blueprints: [...new Set(blueprints)].sort() };
}

/**
 * Reads the lock file of a project, or null when the framework is not installed.
 * @param {string} projectRoot project root
 * @returns {{ framework: string, profile: string, tools: string[], gates: boolean, blueprints?: string[], managed: Record<string, string> } | null}
 */
export function readLock(projectRoot) {
  const text = readText(path.join(projectRoot, LOCK_FILE));
  return text === null ? null : JSON.parse(text);
}

/**
 * Installs (init) or refreshes (sync) the framework files in a project.
 * @param {string} projectRoot project root
 * @param {{ tools?: string[], profile?: string, gates?: boolean, blueprints?: string[], force?: boolean, dryRun?: boolean, applyBlueprints?: string[], managed?: Record<string, string> }} options settings or an existing installation lock
 * @returns {{ path: string, action: string, conflicts?: string[] }[]}
 */
export function install(projectRoot, options) {
  const settings = normalizeOptions(options);
  const plan = buildPlan({ frameworkRoot: FRAMEWORK_ROOT, projectRoot, ...settings, version: FRAMEWORK_VERSION });
  const lock = { framework: FRAMEWORK_VERSION, ...settings };
  const selected = options.applyBlueprints ?? (options.managed === undefined ? undefined : []);
  const shouldApply = (entry) => selected === undefined || entry.kind !== "owned" || selected.includes(entry.blueprint);
  return applyPlan(plan, { projectRoot, force: options.force, dryRun: options.dryRun, lock, previous: readLock(projectRoot)?.managed, shouldApply });
}

/**
 * Verifies an installation against the running framework version.
 * @param {string} projectRoot project root
 * @returns {string[]} errors (empty when in sync)
 */
export function verify(projectRoot) {
  const lock = readLock(projectRoot);
  if (lock === null) return [`${LOCK_FILE} not found: run 'keel init'.`];
  const settings = normalizeOptions(lock);
  const plan = buildPlan({ frameworkRoot: FRAMEWORK_ROOT, projectRoot, ...settings, version: FRAMEWORK_VERSION });
  const errors = verifyPlan(plan, { projectRoot, lockedPaths: Object.keys(lock.managed ?? {}) });
  if (lock.framework !== FRAMEWORK_VERSION) errors.unshift(`Installed with framework ${lock.framework}, running ${FRAMEWORK_VERSION}.`);
  return errors.length > 0 ? [...errors, "Run 'keel sync' for managed files. Restore missing project-owned files explicitly."] : [];
}
