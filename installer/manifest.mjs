/**
 * Adds blueprint defaults to package manifests and reports existing values that differ.
 */
import { isDeepStrictEqual } from "node:util";

/** JSON objects can be merged recursively, while arrays keep their existing value. */
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** Top-level fields whose absence is itself a project choice: CommonJS modules, a publishable package. */
const ABSENCE_KEPT = new Set(["type", "private"]);
const DEPENDENCY_SECTIONS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];

/**
 * Removes defaults that would change an existing project's choices: fields it leaves out on purpose
 * and dependencies it already declares in another section.
 * @param {Record<string, unknown>} current existing manifest
 * @param {Record<string, unknown>} defaults template manifest
 * @returns {Record<string, unknown>} defaults safe to fill in
 */
function projectSafeDefaults(current, defaults) {
  const safe = Object.fromEntries(Object.entries(defaults).filter(([key]) => !ABSENCE_KEPT.has(key) || Object.hasOwn(current, key)));
  for (const section of DEPENDENCY_SECTIONS) {
    if (!isRecord(safe[section])) continue;
    const others = DEPENDENCY_SECTIONS.filter((other) => other !== section && isRecord(current[other]));
    const declaredHere = isRecord(current[section]) ? current[section] : {};
    const addsDuplicate = (name) => !Object.hasOwn(declaredHere, name) && others.some((other) => Object.hasOwn(current[other], name));
    safe[section] = Object.fromEntries(Object.entries(safe[section]).filter(([name]) => !addsDuplicate(name)));
  }
  return safe;
}

/**
 * Fills missing keys while preserving every declared project value.
 * @param {Record<string, unknown>} current existing settings
 * @param {Record<string, unknown>} defaults blueprint settings
 * @param {string[]} parent path to the current object
 * @param {string[]} conflicts paths to preserved, differing values
 * @returns {Record<string, unknown>} merged settings
 */
function fillDefaults(current, defaults, parent, conflicts) {
  const merged = { ...current };
  for (const [key, desired] of Object.entries(defaults)) {
    const location = [...parent, key];
    if (!Object.hasOwn(current, key)) merged[key] = desired;
    else if (isRecord(current[key]) && isRecord(desired)) merged[key] = fillDefaults(current[key], desired, location, conflicts);
    else if (!isDeepStrictEqual(current[key], desired)) conflicts.push(location.join("."));
  }
  return merged;
}

/**
 * Computes a non-destructive package manifest merge. It never adds `type` or `private` to a manifest
 * without them, nor a dependency the manifest already declares in another section.
 * @param {string} source existing package.json
 * @param {string} template rendered package.json defaults
 * @returns {{ content: string | null, conflicts: string[] }} proposed content and field names with differing values
 */
export function prepareManifest(source, template) {
  const current = JSON.parse(source);
  const defaults = JSON.parse(template);
  if (!isRecord(current) || !isRecord(defaults)) throw new Error("Package manifests must contain JSON objects.");
  const conflicts = [];
  const merged = fillDefaults(current, projectSafeDefaults(current, defaults), [], conflicts);
  return { content: isDeepStrictEqual(current, merged) ? null : `${JSON.stringify(merged, null, 2)}\n`, conflicts };
}
