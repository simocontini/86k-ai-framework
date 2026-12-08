import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { findDeclaredRuleIds, findUnknownRuleIds } from "../checks/rule-ids.mjs";
import { createRepo } from "./helpers.mjs";

const CLI = fileURLToPath(new URL("../bin/keel-check.mjs", import.meta.url));

/** Runs the packaged CLI from a consumer repository. */
function runCheck(cwd, command = "rule-ids", base = "refs/heads/no-base") {
  return spawnSync(process.execPath, [CLI, command, "--base", base], { cwd, encoding: "utf8" });
}

// Build undeclared IDs at runtime so the test source can pass its own check.
const unknownSecurityRule = ["SEC", "A98"].join("-");
const unknownNamingRule = ["NAM", "F99"].join("-");
const unknownInfrastructureRule = ["INF", "99"].join("-");

it("does not index fenced entries as declarations", () => {
  const standard = [
    "| `SEC-A2` | Declarative rule |",
    "- **CPX-R3** Declarative rule",
    "```markdown",
    `| ${unknownSecurityRule} | Example |`,
    `- **${unknownNamingRule}** Example`,
    "```",
    "| INF-9 | Declarative rule |",
  ].join("\r\n");

  assert.deepEqual(findDeclaredRuleIds(standard), ["SEC-A2", "CPX-R3", "INF-9"]);
});

it("reports a missing rule within a same-family range", () => {
  const declared = new Set(["INF-2", "INF-3", "INF-5"]);
  assert.deepEqual([...findUnknownRuleIds("See `INF-2`–`INF-5`.", declared)], ["INF-4"]);
});

it("reports an unknown compact endpoint with Markdown formatting and spacing", () => {
  const endpoint = unknownInfrastructureRule.slice(4);
  const citation = "`INF-2` … `" + endpoint + "`";
  assert.deepEqual([...findUnknownRuleIds(citation, new Set(["INF-2"]))], [unknownInfrastructureRule]);
});

it("distinguishes issue links from framework rule citations with the same prefix", () => {
  const ticket = ["API", "123"].join("-");
  const link = "https://issues.example.test/browse/" + ticket;
  assert.deepEqual([...findUnknownRuleIds("See [" + ticket + "](" + link + ") or <" + link + ">.", new Set())], []);
  assert.deepEqual([...findUnknownRuleIds("Follow " + ticket + ".", new Set())], [ticket]);
});

it("accepts installed table and bullet declarations without a base ref", () => {
  const { dir } = createRepo({ "docs/policy.md": "Follow `SEC-A2`, **CPX-R3**, and NAM-F1.\n" });
  const { status, stderr, stdout } = runCheck(dir);

  assert.equal(status, 0, stdout + stderr);
  assert.match(stdout, /PASS\s+rule-ids/);
});

it("reports citations with file and line even if consumer standards declare those IDs", () => {
  const file = "docs/référence.md";
  const { dir } = createRepo({
    [file]: `# Policies\nRead ${unknownSecurityRule} before making changes.\n`,
    "standards/core/00-local.md": `| ID | Rule |\n|---|---|\n| ${unknownSecurityRule} | Local policy |\n`,
  });
  const { status, stderr, stdout } = runCheck(dir);

  assert.equal(status, 1, stdout + stderr);
  assert.match(stdout, /FAIL\s+rule-ids/);
  assert.ok(stdout.includes(`${file}:2`) && stdout.includes(unknownSecurityRule), stdout);
});

it("checks a citation in a tracked filename", () => {
  const file = `docs/${unknownNamingRule}_policy.md`;
  const { dir } = createRepo({ [file]: "# Policy\n" });
  const { status, stderr, stdout } = runCheck(dir);

  assert.equal(status, 1, stdout + stderr);
  assert.ok(stdout.includes(file), stdout);
});

it("accepts full ranges and compact ellipsis endpoints", () => {
  const { dir } = createRepo({
    "README.md": "INF-2-INF-9, `INF-2` – `INF-9`, INF-2…INF-9, INF-2..INF-9, CPX-1…7, CPX-R1…R5, SEC-A1..8.\n",
  });
  const { status, stderr, stdout } = runCheck(dir);

  assert.equal(status, 0, stdout + stderr);
});

it("reports unknown range endpoints in full and compact citations", () => {
  const compactEndpoint = unknownSecurityRule.slice(4);
  const { dir } = createRepo({ "src/check.mjs": `// INF-2-${unknownInfrastructureRule}\n// SEC-A1…${compactEndpoint}\n` });
  const { status, stderr, stdout } = runCheck(dir);

  assert.equal(status, 1, stdout + stderr);
  assert.ok(stdout.split("\n").some((line) => line.includes("src/check.mjs:1") && line.includes(unknownInfrastructureRule)), stdout);
  assert.ok(stdout.split("\n").some((line) => line.includes("src/check.mjs:2") && line.includes(unknownSecurityRule)), stdout);
});

it("ignores external namespaces, lockfiles, binaries, generated files and untracked files", () => {
  const repo = createRepo({
    "README.md": "See ADR-0001, PRODUCT-17, PAY-42, ISO-8601, and XPAY-43.\n",
    "fixtures/data.bin": `\u0000${unknownSecurityRule}`,
    "package-lock.json": `"${unknownSecurityRule}"`,
    "src/generated/client.ts": `// ${unknownSecurityRule}\n`,
  });
  repo.write({ "docs/draft.md": unknownSecurityRule });
  const { status, stderr, stdout } = runCheck(repo.dir);

  assert.equal(status, 0, stdout + stderr);
});

it("runs the rule ID gate as part of all", () => {
  const { dir, base } = createRepo({
    ".framework/config.json": JSON.stringify({ adapters: { required: false } }),
    ".github/workflows/ci.yml": "on: push\npermissions:\n  contents: read\njobs: {}\n",
    "README.md": `${unknownSecurityRule}\n`,
  });
  const { status, stderr, stdout } = runCheck(dir, "all", base);

  assert.equal(status, 1, stdout + stderr);
  assert.deepEqual(stdout.match(/^FAIL.*$/gm), ["FAIL  rule-ids"], stdout);
});
