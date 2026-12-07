/**
 * Check `dependencies` (standard DEP-1): every dependency added to any
 * package.json must be recorded in the approvals file with reason and approver.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { showFile, trackedFiles } from "./lib/git.mjs";
import { readJson } from "./lib/config.mjs";
import { createResult } from "./result.mjs";

const SECTIONS = ["dependencies", "devDependencies", "peerDependencies", "optionalDependencies"];
const REQUIRED_FIELDS = ["name", "reason", "approvedBy", "date"];

/**
 * Collects dependency names declared in a package.json text.
 * @param {string | null} text package.json content (null when absent)
 * @returns {Set<string>}
 */
export function dependencyNames(text) {
  if (!text) return new Set();
  const manifest = JSON.parse(text);
  return new Set(SECTIONS.flatMap((section) => Object.keys(manifest[section] ?? {})));
}

/**
 * Lists dependencies present in HEAD manifests and missing from the base manifests.
 * @param {string} cwd repository root
 * @param {string} base base ref
 * @returns {{ name: string, manifest: string }[]}
 */
export function addedDependencies(cwd, base) {
  const manifests = trackedFiles(cwd, ["package.json", "**/package.json"]).filter((file) => !file.includes("node_modules/"));
  return manifests.flatMap((manifest) => {
    const before = dependencyNames(showFile(base, manifest, cwd));
    const after = dependencyNames(fs.readFileSync(path.join(cwd, manifest), "utf8"));
    return [...after].filter((name) => !before.has(name)).map((name) => ({ name, manifest }));
  });
}

/**
 * Validates approval entries and indexes them by package name.
 * @param {{ dependencies?: Record<string, string>[] }} approvals parsed approvals file
 * @param {string[]} errors collector for malformed entries
 * @returns {Map<string, Record<string, string>>}
 */
export function indexApprovals(approvals, errors) {
  const index = new Map();
  for (const entry of approvals.dependencies ?? []) {
    const missing = REQUIRED_FIELDS.filter((field) => !String(entry[field] ?? "").trim());
    if (missing.length > 0) errors.push(`Approval for '${entry.name ?? "?"}' is missing: ${missing.join(", ")}`);
    else index.set(entry.name, entry);
  }
  return index;
}

/**
 * True when the package exists on the npm registry (guards against hallucinated names).
 * @param {string} name package name
 * @returns {boolean}
 */
export function existsOnRegistry(name) {
  try {
    execFileSync("npm", ["view", name, "name"], { stdio: ["ignore", "pipe", "ignore"], timeout: 30_000 });
    return true;
  } catch {
    return false;
  }
}

/**
 * Runs the dependencies check.
 * @param {{ cwd: string, base: string, config: typeof import("./lib/config.mjs").DEFAULT_CONFIG, verifyRegistry?: boolean }} context
 * @returns {import("./result.mjs").CheckResult}
 */
export function checkDependencies({ cwd, base, config, verifyRegistry = false }) {
  const result = createResult("dependencies");
  const approvals = indexApprovals(readJson(path.join(cwd, config.dependencies.approvalsFile), {}), result.errors);
  const added = addedDependencies(cwd, base);
  for (const { name, manifest } of added) {
    if (!approvals.has(name)) {
      result.errors.push(`New dependency '${name}' in ${manifest} is not approved. Add it to ${config.dependencies.approvalsFile} with reason, approvedBy and date.`);
    } else if (verifyRegistry && !existsOnRegistry(name)) {
      result.errors.push(`Dependency '${name}' was not found on the npm registry: possible hallucinated or typo-squatted name.`);
    }
  }
  result.notes.push(added.length === 0 ? "No new dependencies." : `${added.length} new dependency declaration(s) checked.`);
  return result;
}

/**
 * Writes an approvals file listing every current dependency as baseline (first adoption).
 * @param {string} cwd repository root
 * @param {typeof import("./lib/config.mjs").DEFAULT_CONFIG} config
 * @returns {string} path written
 */
export function writeBaselineApprovals(cwd, config) {
  const manifests = trackedFiles(cwd, ["package.json", "**/package.json"]).filter((file) => !file.includes("node_modules/"));
  const names = new Set(manifests.flatMap((manifest) => [...dependencyNames(fs.readFileSync(path.join(cwd, manifest), "utf8"))]));
  const date = new Date().toISOString().slice(0, 10);
  const dependencies = [...names].sort().map((name) => ({ name, reason: "baseline at framework adoption", approvedBy: "baseline", date }));
  const target = path.join(cwd, config.dependencies.approvalsFile);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify({ dependencies }, null, 2)}\n`);
  return target;
}
