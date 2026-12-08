#!/usr/bin/env node
/**
 * 86k-check: runs the framework gates. Exit code 1 when any check fails.
 *
 *   86k-check all [--base <ref>]          run every check
 *   86k-check docs|dependencies|secrets [--base <ref>]
 *   86k-check ci-policy
 *   86k-check adapters                    installed rules/skills/adapters match the framework version
 *   86k-check rule-ids                    validate rule citations in tracked paths and text
 *   86k-check secrets --all               scan every tracked file
 *   86k-check dependencies --verify-registry
 *   86k-check dependencies --init         write the baseline approvals file (first adoption)
 *
 * Base ref: --base, else $FRAMEWORK_BASE_REF, else `baseRef` in .framework/config.json.
 */
import process from "node:process";
import { checkAdapters, checkCiPolicy, checkDependencies, checkDocs, checkEslintDisables, checkRuleIds, checkSecrets, loadConfig, writeBaselineApprovals } from "../checks/index.mjs";
import { chooseBaseRef, git, refExists } from "../checks/lib/git.mjs";

const NEEDS_BASE = new Set(["docs", "dependencies", "secrets"]);
const CHECKS = {
  adapters: (context) => checkAdapters(context),
  "ci-policy": (context) => checkCiPolicy(context),
  dependencies: (context) => checkDependencies(context),
  docs: (context) => checkDocs(context),
  "eslint-disables": (context) => checkEslintDisables(context),
  "rule-ids": (context) => checkRuleIds(context),
  secrets: (context) => checkSecrets(context),
};

/**
 * Parses argv into a command and flags.
 * @param {string[]} argv arguments after the script name
 * @returns {{ command: string, base?: string, flags: Set<string> }}
 */
function parseArgs(argv) {
  const [command = "all", ...rest] = argv;
  const baseIndex = rest.indexOf("--base");
  const base = baseIndex === -1 ? undefined : rest[baseIndex + 1];
  return { command, base, flags: new Set(rest.filter((arg) => arg.startsWith("--"))) };
}

/**
 * Prints a result and returns true when it passed.
 * @param {import("../checks/result.mjs").CheckResult} result
 * @returns {boolean}
 */
function report(result) {
  const passed = result.errors.length === 0;
  console.log(`${passed ? "PASS" : "FAIL"}  ${result.name}`);
  for (const note of result.notes) console.log(`      ${note}`);
  for (const error of result.errors) console.log(`   ✗  ${error}`);
  return passed;
}

/**
 * Entry point.
 * @returns {number} process exit code
 */
function main() {
  const { command, base: cliBase, flags } = parseArgs(process.argv.slice(2));
  const cwd = git(["rev-parse", "--show-toplevel"], process.cwd());
  const config = loadConfig(cwd);
  if (command === "dependencies" && flags.has("--init")) {
    console.log(`Baseline approvals written to ${writeBaselineApprovals(cwd, config)}`);
    return 0;
  }
  const names = command === "all" ? Object.keys(CHECKS) : [command];
  if (!names.every((name) => name in CHECKS)) {
    console.error(`Unknown command '${command}'. Use: all, ${Object.keys(CHECKS).join(", ")}.`);
    return 2;
  }
  const base = chooseBaseRef({ cliBase, envBase: process.env.FRAMEWORK_BASE_REF, configBase: config.baseRef });
  const needsBase = names.some((name) => NEEDS_BASE.has(name)) && !(command === "secrets" && flags.has("--all"));
  if (needsBase && !refExists(base, cwd)) {
    console.error(`Base ref '${base}' not found. Fetch it (checkout with fetch-depth: 0) or pass --base <ref>.`);
    return 2;
  }
  const context = { cwd, base, config, all: flags.has("--all"), verifyRegistry: flags.has("--verify-registry") };
  const results = names.map((name) => report(CHECKS[name](context)));
  return results.every(Boolean) ? 0 : 1;
}

process.exitCode = main();
