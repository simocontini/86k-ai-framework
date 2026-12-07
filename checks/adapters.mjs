/**
 * Check `adapters` (standard DOC-5, ADR-0004): the framework files installed in the
 * project (vendored rules, skills, tool adapters) match the framework version in use.
 */
import { verify } from "../installer/index.mjs";
import { createResult } from "./result.mjs";

/**
 * Runs the adapters check.
 * @param {{ cwd: string, config: typeof import("./lib/config.mjs").DEFAULT_CONFIG }} context
 * @returns {import("./result.mjs").CheckResult}
 */
export function checkAdapters({ cwd, config }) {
  const result = createResult("adapters");
  if (!config.adapters.required) {
    result.notes.push("Adapters not required by .framework/config.json.");
    return result;
  }
  result.errors.push(...verify(cwd));
  if (result.errors.length === 0) result.notes.push("Rules, skills and tool adapters are in sync.");
  return result;
}
