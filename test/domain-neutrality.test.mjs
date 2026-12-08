import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { it } from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
// Keep fragments separate so this test can scan its own source.
const TERMS = [
  /labo/.source + "ria",
  /employ/.source + "ees?",
  /compan/.source + "y",
  ["weekly", "hours"].join("[\\s_-]*"),
  ["part", "time"].join("[\\s_-]*"),
  /pay/.source + "roll",
  "\\bh" + "r\\b",
  /pays/.source + "lips?",
  ["net", "pay"].join("[\\s_-]*"),
  /sala/.source + "ry",
  /dipen/.source + "dent[ei]",
  /azien/.source + "d[ae]",
  ["busta", "paga"].join("\\s+"),
];
const DOMAIN_REFERENCE = new RegExp(TERMS.join("|"), "i");

/**
 * Lists versionable files, including changes under development.
 * @returns {string[]} repository-relative paths
 */
function repositoryFiles() {
  const paths = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], {
    cwd: ROOT,
    encoding: "utf8",
  }).split("\0").filter(Boolean);
  return [...new Set(paths)];
}

/**
 * Collects domain references in a path and in its text contents.
 * @param {string} file repository-relative path
 * @returns {string[]} matching locations
 */
function domainLocations(file) {
  const absolute = path.join(ROOT, file);
  if (!fs.lstatSync(absolute, { throwIfNoEntry: false })?.isFile()) return [];
  const findings = DOMAIN_REFERENCE.test(file) ? [file] : [];
  const source = fs.readFileSync(absolute, "utf8");
  if (source.includes("\0")) return findings;
  source.split(/\r?\n/).forEach((line, index) => {
    if (DOMAIN_REFERENCE.test(line)) findings.push(`${file}:${index + 1}`);
  });
  return findings;
}

it("keeps all framework examples and documentation domain-neutral", () => {
  const findings = repositoryFiles().flatMap(domainLocations);
  assert.equal(findings.length, 0, findings.join("\n"));
});
