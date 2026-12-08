/**
 * Check `rule-ids` (standard DOC-10): references in tracked paths and UTF-8 text
 * resolve to the rule IDs declared by the installed framework's core standards.
 */
import { isUtf8 } from "node:buffer";
import fs from "node:fs";
import path from "node:path";
import { git } from "./lib/git.mjs";
import { matchesAny } from "./lib/glob.mjs";
import { createResult } from "./result.mjs";

const CORE_DIRECTORY = path.resolve(import.meta.dirname, "../standards/core");
// Match the reserved prefixes listed in standards/README.md, even if a rule is removed.
const RULE_FAMILIES = "API|ARC|CMT|CPX|DB|DEP|DOC|ERR|GIT|INF|NAM|SEC|TST|UI";
const RULE_NUMBER = String.raw`[A-Z]?\d+`;
const RULE_ID = `(?:${RULE_FAMILIES})-${RULE_NUMBER}`;

const CODE_FENCE = /^ {0,3}(?<marker>`{3,}|~{3,})(?<trailing>[^\r]*)/;
const INLINE_MARKUP = "`|\\*\\*";
const TABLE_ID = new RegExp(String.raw`^ {0,3}\|\s*(?<markup>${INLINE_MARKUP}|)(?<id>${RULE_ID})\k<markup>\s*\|`);
const BULLET_ID = new RegExp(
  String.raw`^ {0,3}[-*+]\s+(?:(?<markup>${INLINE_MARKUP})(?<markedId>${RULE_ID})\k<markup>(?=\s|:|$)|(?<plainId>${RULE_ID})\s*:)`,
);

const ELLIPSIS = String.raw`(?:\.{2,3}|…)`;
const END_BOUNDARY = "(?![A-Za-z0-9])";
// Match full endpoints with a dash or ellipsis and compact endpoints with an ellipsis.
// Leave full endpoints unconsumed so a chain of ranges can share an ID.
const RULE_CITATION = new RegExp(
  String.raw`(?<![A-Za-z0-9])(?<first>${RULE_ID})${END_BOUNDARY}` +
    String.raw`(?=\x60?\s*(?:${ELLIPSIS}|[-–—])\s*\x60?(?<last>${RULE_ID})${END_BOUNDARY}` +
    String.raw`|\x60?\s*${ELLIPSIS}\s*\x60?(?<shortLast>${RULE_NUMBER})(?![A-Za-z0-9-])|)`,
  "g",
);

const TICKET_ID = String.raw`[A-Z][A-Z0-9]+-\d+`;
const ISSUE_PATH = String.raw`https?:\/\/[^\s<>()]+?\/(?:browse|issues?)\/`;
const ISSUE_LINK = new RegExp(
  String.raw`\[(?<ticket>${TICKET_ID})\]\(${ISSUE_PATH}(?:\k<ticket>|\d+)(?:[?#][^\s<>()]*)?\)` +
    String.raw`|${ISSUE_PATH}${TICKET_ID}(?![\w-])`,
  "g",
);

const IGNORED_FILES = [
  "**/{node_modules,dist,build,coverage,.next,generated,__snapshots__}/**",
  "**/{pnpm-lock.yaml,package-lock.json,npm-shrinkwrap.json,go.sum}",
  "**/*.{lock,lockb,snap,map}",
];

/**
 * Reads the ID column of tables and labels at the start of rule bullets.
 * @param {string} markdown one core standards document
 * @returns {string[]} declared IDs
 */
export function findDeclaredRuleIds(markdown) {
  const declared = [];
  let openFence;
  for (const line of markdown.split("\n")) {
    const fence = CODE_FENCE.exec(line)?.groups;
    if (fence) {
      if (!openFence) openFence = fence.marker;
      else if (fence.marker.startsWith(openFence) && !fence.trailing.trim()) openFence = undefined;
      continue;
    }
    if (openFence) continue;
    const table = TABLE_ID.exec(line)?.groups;
    const bullet = BULLET_ID.exec(line)?.groups;
    const id = table?.id ?? bullet?.markedId ?? bullet?.plainId;
    if (id) declared.push(id);
  }
  return declared;
}

/** Reads rule declarations from the installed framework's core Markdown files. */
function readDeclaredIds() {
  const files = fs.readdirSync(CORE_DIRECTORY, { withFileTypes: true });
  return new Set(files.filter((file) => file.isFile() && file.name.endsWith(".md")).flatMap((file) => {
    const markdown = fs.readFileSync(path.join(CORE_DIRECTORY, file.name), "utf8");
    return findDeclaredRuleIds(markdown);
  }));
}

/** Compact endpoints inherit the family and, when omitted, the letter in the first ID. */
function expandEndpoint(first, endpoint) {
  const prefix = first.replace(/[A-Z]?\d+$/, "");
  return /^\d/.test(endpoint) ? first.replace(/\d+$/, endpoint) : `${prefix}${endpoint}`;
}

/** Returns the first undeclared member between two endpoints of the same rule series. */
function findRangeGap(first, last, declared) {
  const prefix = first.replace(/\d+$/, "");
  if (prefix !== last.replace(/\d+$/, "")) return undefined;
  const firstNumber = BigInt(first.slice(prefix.length));
  const lastNumber = BigInt(last.slice(prefix.length));
  const [low, high] = firstNumber < lastNumber ? [firstNumber, lastNumber] : [lastNumber, firstNumber];
  for (let number = low + 1n; number < high; number += 1n) {
    const candidate = `${prefix}${number}`;
    if (!declared.has(candidate)) return candidate;
  }
  return undefined;
}

/**
 * Finds undeclared rule IDs in a line of text or a path.
 * @param {string} text a line of text or a tracked path
 * @param {ReadonlySet<string>} declared IDs from the core standards
 * @returns {Set<string>} undeclared IDs
 */
export function findUnknownRuleIds(text, declared) {
  const unknown = new Set();
  const citations = text.replace(ISSUE_LINK, " ").matchAll(RULE_CITATION);
  for (const { groups: { first, last, shortLast } } of citations) {
    const endpoint = shortLast === undefined ? last : expandEndpoint(first, shortLast);
    const hasFirst = declared.has(first);
    if (!hasFirst) unknown.add(first);
    if (endpoint === undefined) continue;
    if (!declared.has(endpoint)) unknown.add(endpoint);
    else if (hasFirst) {
      const gap = findRangeGap(first, endpoint, declared);
      if (gap !== undefined) unknown.add(gap);
    }
  }
  return unknown;
}

/** Reads tracked paths without Git quoting or ambiguity around embedded newlines. */
function listTrackedPaths(cwd) {
  const entries = git(["ls-files", "--stage", "-z"], cwd).split("\0").filter(Boolean);
  return new Set(entries.map((entry) => entry.slice(entry.indexOf("\t") + 1)));
}

/** Reports each distinct unknown ID found at the given location. */
function checkCitations(text, location, declared, errors) {
  for (const id of findUnknownRuleIds(text, declared)) errors.push(`${location}: unknown Keel rule ID ${id}.`);
}

/** Checks a tracked path and scans its working-tree contents when it is a regular text file. */
function checkPath(file, cwd, declared, errors) {
  if (matchesAny(file, IGNORED_FILES)) return;
  const absolute = path.join(cwd, file);
  const stat = fs.lstatSync(absolute, { throwIfNoEntry: false });
  if (!stat) return;
  checkCitations(file, `${file} (path)`, declared, errors);
  if (!stat.isFile()) return;

  const content = fs.readFileSync(absolute);
  if (content.includes(0) || !isUtf8(content)) return;
  for (const [index, line] of content.toString("utf8").split("\n").entries()) {
    checkCitations(line, `${file}:${index + 1}`, declared, errors);
  }
}

/**
 * Checks rule citations against the installed framework's declarations.
 * @param {{ cwd: string }} context the Git repository root to scan
 * @returns {import("./result.mjs").CheckResult}
 */
export function checkRuleIds({ cwd }) {
  const result = createResult("rule-ids");
  const declared = readDeclaredIds();
  if (declared.size === 0) {
    result.errors.push("No rule IDs are declared in the installed framework's standards/core.");
    return result;
  }
  for (const file of listTrackedPaths(cwd)) checkPath(file, cwd, declared, result.errors);
  result.notes.push(`${declared.size} declared core rule IDs checked against tracked files.`);
  return result;
}
