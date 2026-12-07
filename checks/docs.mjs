/**
 * Check `docs` (standard DOC-1): a change to source code must ship with a
 * documentation change, or declare `Docs-Impact: none - <reason>` in a commit.
 */
import { changedFiles, commitMessages } from "./lib/git.mjs";
import { matchesAny } from "./lib/glob.mjs";
import { createResult } from "./result.mjs";

const WAIVER = /^Docs-Impact:\s*none\s*[-–—:]\s*(\S.{9,})$/im;

/**
 * Splits changed files into source and documentation changes.
 * @param {string[]} files changed paths
 * @param {typeof import("./lib/config.mjs").DEFAULT_CONFIG.docs} docsConfig
 * @returns {{ source: string[], docs: string[] }}
 */
export function classifyChanges(files, docsConfig) {
  const source = files.filter(
    (file) => matchesAny(file, docsConfig.sourceGlobs) && !matchesAny(file, docsConfig.ignoreGlobs) && !matchesAny(file, docsConfig.docGlobs),
  );
  const docs = files.filter((file) => matchesAny(file, docsConfig.docGlobs));
  return { source, docs };
}

/**
 * Returns the waiver reason found in commit messages, if any.
 * @param {string} messages concatenated commit messages
 * @returns {string | null}
 */
export function findWaiver(messages) {
  const match = WAIVER.exec(messages);
  return match ? match[1].trim() : null;
}

/**
 * Runs the docs check.
 * @param {{ cwd: string, base: string, config: typeof import("./lib/config.mjs").DEFAULT_CONFIG }} context
 * @returns {import("./result.mjs").CheckResult}
 */
export function checkDocs({ cwd, base, config }) {
  const result = createResult("docs");
  const { source, docs } = classifyChanges(changedFiles(base, cwd), config.docs);
  if (source.length === 0) {
    result.notes.push("No source changes: nothing to document.");
    return result;
  }
  if (docs.length > 0) {
    result.notes.push(`Source changes documented in: ${docs.join(", ")}`);
    return result;
  }
  const waiver = findWaiver(commitMessages(base, cwd));
  if (waiver) {
    result.notes.push(`Docs waived by commit trailer: ${waiver}`);
    return result;
  }
  result.errors.push(
    `${source.length} source file(s) changed without documentation (${source.slice(0, 5).join(", ")}${source.length > 5 ? ", ..." : ""}). ` +
      "Update docs/, a README or CHANGELOG.md, or add the commit trailer 'Docs-Impact: none - <reason of at least 10 chars>'.",
  );
  return result;
}
