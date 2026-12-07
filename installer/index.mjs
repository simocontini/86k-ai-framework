/**
 * Installer entry points shared by `86k init`, `86k sync` and `86k-check adapters`.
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

/**
 * Validates and normalizes installation options.
 * @param {{ tools?: string[], profile?: string, gates?: boolean }} options raw options
 * @returns {{ tools: string[], profile: string, gates: boolean }}
 */
export function normalizeOptions({ tools = TOOLS, profile = "ts-fullstack", gates = true }) {
  const unknown = tools.filter((tool) => !TOOLS.includes(tool));
  if (unknown.length > 0) throw new Error(`Unknown tool(s): ${unknown.join(", ")}. Known: ${TOOLS.join(", ")}`);
  if (!PROFILES.includes(profile)) throw new Error(`Unknown profile '${profile}'. Known: ${PROFILES.join(", ")}`);
  return { tools: [...tools].sort(), profile, gates };
}

/**
 * Reads the lock file of a project, or null when the framework is not installed.
 * @param {string} projectRoot project root
 * @returns {{ framework: string, profile: string, tools: string[], gates: boolean, managed: Record<string, string> } | null}
 */
export function readLock(projectRoot) {
  const text = readText(path.join(projectRoot, LOCK_FILE));
  return text === null ? null : JSON.parse(text);
}

/**
 * Installs (init) or refreshes (sync) the framework files in a project.
 * @param {string} projectRoot project root
 * @param {{ tools?: string[], profile?: string, gates?: boolean, force?: boolean, dryRun?: boolean }} options
 * @returns {{ path: string, action: string }[]}
 */
export function install(projectRoot, options) {
  const settings = normalizeOptions(options);
  const plan = buildPlan({ frameworkRoot: FRAMEWORK_ROOT, projectRoot, ...settings, version: FRAMEWORK_VERSION });
  const lock = { framework: FRAMEWORK_VERSION, ...settings };
  return applyPlan(plan, { projectRoot, force: options.force, dryRun: options.dryRun, lock });
}

/**
 * Verifies an installation against the running framework version.
 * @param {string} projectRoot project root
 * @returns {string[]} errors (empty when in sync)
 */
export function verify(projectRoot) {
  const lock = readLock(projectRoot);
  if (lock === null) return [`${LOCK_FILE} not found: run '86k init'.`];
  const settings = normalizeOptions(lock);
  const plan = buildPlan({ frameworkRoot: FRAMEWORK_ROOT, projectRoot, ...settings, version: FRAMEWORK_VERSION });
  const errors = verifyPlan(plan, { projectRoot, lockedPaths: Object.keys(lock.managed ?? {}) });
  if (lock.framework !== FRAMEWORK_VERSION) errors.unshift(`Installed with framework ${lock.framework}, running ${FRAMEWORK_VERSION}.`);
  return errors.length > 0 ? [...errors, "Run '86k sync' and commit the result."] : [];
}
