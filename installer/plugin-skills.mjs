/**
 * Skills shipped in the `keel` Claude Code plugin (ADR-0010). The plugin carries a copy of every
 * framework skill, with paths rewritten to the project's vendored `.framework/` like the installer
 * does, next to the plugin's own command skills (`keel-*`). `skills/` stays the only source:
 * regenerate the copy with `pnpm run sync:plugin-skills`, and a test fails when it is stale.
 */
import fs from "node:fs";
import path from "node:path";
import { listFiles } from "./files.mjs";
import { rewriteFrameworkPaths } from "./plan.mjs";

/** Plugin directory, relative to the framework root. */
export const PLUGIN_DIR = "plugins/keel";
/** Prefix of the plugin's own command skills, which are not copies of framework skills. */
export const COMMAND_PREFIX = "keel-";

/**
 * Lists the framework skill files as they must appear in the plugin.
 * @param {string} frameworkRoot framework root
 * @returns {{ path: string, content: string }[]} paths relative to the plugin's `skills/`
 */
export function pluginSkillFiles(frameworkRoot) {
  const source = path.join(frameworkRoot, "skills");
  return listFiles(source).map((file) => ({ path: file, content: rewriteFrameworkPaths(fs.readFileSync(path.join(source, file), "utf8")) }));
}

/**
 * Lists the framework skill files present in the plugin (command skills excluded).
 * @param {string} frameworkRoot framework root
 * @returns {string[]} paths relative to the plugin's `skills/`
 */
export function copiedSkillFiles(frameworkRoot) {
  return listFiles(path.join(frameworkRoot, PLUGIN_DIR, "skills")).filter((file) => !file.startsWith(COMMAND_PREFIX));
}
