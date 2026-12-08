/**
 * Applies an installation plan and verifies an existing installation.
 */
import path from "node:path";
import { readText, sha256, writeText } from "./files.mjs";
import { prepareManifest } from "./manifest.mjs";

export const LOCK_FILE = ".framework/lock.json";

/**
 * Deep-merges `fragment` into `target` (objects only; fragment wins on scalars).
 * @param {Record<string, any>} target existing object
 * @param {Record<string, any>} fragment keys to ensure
 * @returns {Record<string, any>}
 */
export function mergeJson(target, fragment) {
  const result = { ...target };
  for (const [key, value] of Object.entries(fragment)) {
    const isObject = value && typeof value === "object" && !Array.isArray(value);
    result[key] = isObject ? mergeJson(result[key] ?? {}, value) : value;
  }
  return result;
}

/**
 * True when every key of `fragment` is present with the same value in `target`.
 * @param {any} target existing value
 * @param {any} fragment expected subset
 * @returns {boolean}
 */
export function containsJson(target, fragment) {
  if (!fragment || typeof fragment !== "object") return target === fragment;
  return Object.entries(fragment).every(([key, value]) => target && containsJson(target[key], value));
}

/**
 * Computes the content an entry should have given the current file, or null to leave it untouched.
 * @param {object} entry plan entry
 * @param {string | null} current current file content
 * @param {boolean} force overwrite owned files
 * @returns {string | null}
 */
export function desiredContent(entry, current, force) {
  if (entry.kind === "managed") return entry.content;
  if (entry.kind === "owned") return current === null || force ? entry.content : null;
  if (entry.kind === "json") return `${JSON.stringify(mergeJson(JSON.parse(current ?? "{}"), entry.fragment), null, 2)}\n`;
  throw new Error(`Unknown installation entry kind: ${entry.kind}`);
}

/** Normalizes platform line endings and trailing whitespace for pointer files. */
function normalizePointer(content) {
  return content.replaceAll("\r\n", "\n").trimEnd();
}

/** Protects instructions written by the project while upgrading known generated pointers. */
function prepareAdapter(entry, current, previousHash) {
  if (current === null) return { content: entry.content, conflicts: [] };
  const normalized = normalizePointer(current);
  if (normalized === normalizePointer(entry.content)) return { content: null, conflicts: [] };
  const hashes = [current, current.replaceAll("\r\n", "\n")].map(sha256);
  if (normalized === entry.legacy || hashes.includes(previousHash)) return { content: entry.content, conflicts: [] };
  return { content: null, conflicts: ["move the local instructions into AGENTS.md and restore the pointer"] };
}

/** Resolves managed and project-owned entry updates. */
function prepareEntry(entry, current, force, previousHash) {
  if (entry.kind === "adapter") return prepareAdapter(entry, current, previousHash);
  if (entry.mergeManifest && current !== null) return prepareManifest(current, entry.content);
  return { content: desiredContent(entry, current, force), conflicts: [] };
}

/** Computes the proposed content and the report for one file. */
function planWrite(entry, current, force, previousHash) {
  const { content, conflicts } = prepareEntry(entry, current, force, previousHash);
  const action = content === null || content === current ? "unchanged" : current === null ? "created" : "updated";
  const report = { path: entry.path, action };
  if (conflicts.length > 0) report.conflicts = conflicts;
  return { content, report };
}

/**
 * Applies the plan to the project and writes the lock file.
 * @param {object[]} plan entries from buildPlan
 * @param {{ projectRoot: string, force?: boolean, dryRun?: boolean, lock: Record<string, unknown>, previous?: Record<string, string>, shouldApply?: (entry: object) => boolean }} options
 * @returns {{ path: string, action: string, conflicts?: string[] }[]} what was done
 */
export function applyPlan(plan, { projectRoot, force = false, dryRun = false, lock, previous = {}, shouldApply = () => true }) {
  const log = [];
  const writes = new Map();
  for (const entry of plan) {
    if (!shouldApply(entry)) continue;
    const file = path.join(projectRoot, entry.path);
    const current = writes.has(file) ? writes.get(file) : readText(file);
    const { content, report } = planWrite(entry, current, force, previous[entry.path]);
    if (report.action !== "unchanged") writes.set(file, content);
    log.push(report);
  }
  const managed = Object.fromEntries(plan.filter((entry) => ["managed", "adapter"].includes(entry.kind)).map((entry) => [entry.path, sha256(entry.content)]));
  if (!dryRun) {
    for (const [file, content] of writes) writeText(file, content);
    writeText(path.join(projectRoot, LOCK_FILE), `${JSON.stringify({ ...lock, managed }, null, 2)}\n`);
  }
  return log;
}

/**
 * Verifies that the project matches the plan (no drift, nothing missing).
 * @param {object[]} plan entries from buildPlan
 * @param {{ projectRoot: string, lockedPaths: string[] }} options
 * @returns {string[]} errors
 */
export function verifyPlan(plan, { projectRoot, lockedPaths }) {
  const errors = [];
  const expected = new Set();
  for (const entry of plan) {
    const current = readText(path.join(projectRoot, entry.path));
    if (["managed", "adapter"].includes(entry.kind)) expected.add(entry.path);
    if (current === null && (entry.removable || entry.layout)) continue;
    if (current === null) errors.push(`Missing ${entry.path}`);
    else if (entry.kind === "managed" && current !== entry.content) errors.push(`${entry.path} differs from the framework version (edited locally or framework upgraded)`);
    else if (entry.kind === "json" && !containsJson(JSON.parse(current), entry.fragment)) errors.push(`${entry.path} lacks the framework settings`);
    else if (entry.kind === "adapter" && normalizePointer(current) !== normalizePointer(entry.content)) errors.push(`${entry.path} must only point to AGENTS.md. Move local instructions there. Expected content: ${entry.content.trim()}`);
  }
  for (const stale of lockedPaths.filter((file) => !expected.has(file))) errors.push(`${stale} is no longer part of the framework: remove it`);
  return errors;
}
