/**
 * Minimal git helpers used by the checks. All commands are read-only.
 */
import { execFileSync } from "node:child_process";

const ZERO_SHA = /^0{40}$/;

/**
 * Runs a git command and returns stdout.
 * @param {string[]} args git arguments
 * @param {string} cwd repository root
 * @param {boolean} [trim=true] trim surrounding whitespace for text output
 * @returns {string}
 */
export function git(args, cwd, trim = true) {
  const output = execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
  return trim ? output.trim() : output;
}

/**
 * True when the ref resolves to a commit.
 * @param {string} ref git ref or sha
 * @param {string} cwd repository root
 * @returns {boolean}
 */
export function refExists(ref, cwd) {
  try {
    git(["rev-parse", "--verify", "--quiet", `${ref}^{commit}`], cwd);
    return true;
  } catch {
    return false;
  }
}

/**
 * Picks the base ref to compare against: CLI flag, then env, then config.
 * A zero sha (new branch push) falls back to the configured ref.
 * @param {{ cliBase?: string, envBase?: string, configBase: string }} sources
 * @returns {string}
 */
export function chooseBaseRef({ cliBase, envBase, configBase }) {
  const candidate = cliBase || envBase || "";
  return candidate && !ZERO_SHA.test(candidate) ? candidate : configBase;
}

/**
 * Lists files changed between the merge base of `base` and HEAD.
 * @param {string} base base ref
 * @param {string} cwd repository root
 * @returns {string[]}
 */
export function changedFiles(base, cwd) {
  const output = git(["diff", "--name-only", "--diff-filter=ACMR", `${base}...HEAD`], cwd);
  return output ? output.split("\n") : [];
}

/**
 * Returns the full messages of commits in base..HEAD.
 * @param {string} base base ref
 * @param {string} cwd repository root
 * @returns {string}
 */
export function commitMessages(base, cwd) {
  return git(["log", "--format=%B%n---keel---", `${base}..HEAD`], cwd);
}

/**
 * Reads a file at a given ref; returns null when it does not exist there.
 * @param {string} ref git ref
 * @param {string} file repository-relative path
 * @param {string} cwd repository root
 * @returns {string | null}
 */
export function showFile(ref, file, cwd) {
  try {
    return git(["show", `${ref}:${file}`], cwd);
  } catch {
    return null;
  }
}

/**
 * Lists tracked files, optionally filtered by git pathspecs.
 * @param {string} cwd repository root
 * @param {string[]} [pathspecs]
 * @returns {string[]}
 */
export function trackedFiles(cwd, pathspecs = []) {
  const output = git(["ls-files", "-z", "--", ...pathspecs], cwd, false);
  return output.split("\0").filter(Boolean);
}
