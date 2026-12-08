/**
 * `86k bootstrap`: the deterministic part of starting a product from the 86k starter.
 * The `bootstrap-mvp` skill asks the questions; this module installs the framework with the
 * blueprints that match the answers and records the choices in `.framework/project.json` (DOC-12).
 */
import { BLUEPRINTS, FRAMEWORK_VERSION, install, readLock } from "./index.mjs";
import { buildProjectSettings, PROJECT_FILE, readProjectSettings, validateProjectSettings, writeProjectSettings } from "./project.mjs";

/** Blueprints applied for each design system choice. Entries missing from this framework version are skipped. */
export const DESIGN_BLUEPRINTS = {
  "86k-admin-ui": [],
  custom: [],
};

/**
 * Lists the blueprints a design system choice needs and this framework version provides.
 * @param {string} system design system identifier
 * @param {string[]} [available] blueprint names shipped with the framework
 * @returns {string[]}
 */
export function blueprintsForDesign(system, available = BLUEPRINTS) {
  return (DESIGN_BLUEPRINTS[system] ?? []).filter((name) => available.includes(name));
}

/**
 * Reports whether the project already completed the bootstrap.
 * @param {unknown} settings parsed project settings or null
 * @returns {boolean}
 */
export function isBootstrapped(settings) {
  return typeof settings?.bootstrap?.completedAt === "string";
}

/**
 * Installs or extends the framework installation with the selected blueprints.
 * @param {string} projectRoot project root
 * @param {string[]} blueprints blueprints required by the answers
 * @param {{ tools?: string[], dryRun: boolean }} options install options
 * @returns {{ path: string, action: string }[]}
 */
function installForBootstrap(projectRoot, blueprints, { tools, dryRun }) {
  const lock = readLock(projectRoot);
  if (lock === null) return install(projectRoot, { tools, blueprints, dryRun });
  const installed = lock.blueprints ?? [];
  const applyBlueprints = blueprints.filter((name) => !installed.includes(name));
  return install(projectRoot, { ...lock, blueprints: [...installed, ...applyBlueprints], applyBlueprints, dryRun });
}

/**
 * Runs the bootstrap: validates the answers, installs the framework and writes the project file.
 * @param {string} projectRoot project root
 * @param {Parameters<typeof buildProjectSettings>[0] & { force?: boolean }} answers user answers
 * @param {{ tools?: string[], dryRun?: boolean, now?: Date }} [options] install options and clock
 * @returns {{ settings: object, log: { path: string, action: string }[] }}
 */
export function bootstrapProject(projectRoot, answers, { tools, dryRun = false, now = new Date() } = {}) {
  if (isBootstrapped(readProjectSettings(projectRoot)) && !answers.force) {
    throw new Error(`${PROJECT_FILE} already records a completed bootstrap. Change it through a reviewed PR, or pass --force to replace it.`);
  }
  const settings = buildProjectSettings(answers, { version: FRAMEWORK_VERSION, now });
  const errors = validateProjectSettings(settings);
  if (errors.length > 0) throw new Error(`Invalid bootstrap answers:\n- ${errors.join("\n- ")}`);
  const log = installForBootstrap(projectRoot, blueprintsForDesign(settings.design.system), { tools, dryRun });
  if (!dryRun) writeProjectSettings(projectRoot, settings);
  return { settings, log: [...log, { path: PROJECT_FILE, action: answers.force ? "updated" : "created" }] };
}
