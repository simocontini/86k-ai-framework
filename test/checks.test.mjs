import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { checkCiPolicy, checkDependencies, checkDocs, checkSecrets, DEFAULT_CONFIG } from "../checks/index.mjs";
import { chooseBaseRef } from "../checks/lib/git.mjs";
import { globToRegex } from "../checks/lib/glob.mjs";
import { findSecrets, isForbiddenFile } from "../checks/secrets.mjs";
import { createRepo } from "./helpers.mjs";

const config = structuredClone(DEFAULT_CONFIG);
const SHA = "34e114876b0b11c390a56381ad16ebd13914f8d5";
// Fake credentials are assembled at runtime so this file never contains one.
const fakeGithubToken = ["ghp", "_", "a".repeat(36)].join("");
const fakeAwsKey = ["AK", "IA", "ABCDEFGHIJKLMNOP"].join("");

describe("glob", () => {
  it("matches globstar, star and braces", () => {
    assert.ok(globToRegex("apps/**").test("apps/web/src/a.ts"));
    assert.ok(globToRegex("**/README.md").test("README.md"));
    assert.ok(globToRegex("**/README.md").test("packages/x/README.md"));
    assert.ok(globToRegex("**/*.{test,spec}.*").test("src/a.test.ts"));
    assert.ok(!globToRegex("src/*.ts").test("src/deep/a.ts"));
  });
});

describe("base ref selection", () => {
  it("prefers CLI, then env, and ignores the zero sha of new branches", () => {
    assert.equal(chooseBaseRef({ cliBase: "abc", envBase: "def", configBase: "origin/main" }), "abc");
    assert.equal(chooseBaseRef({ envBase: "def", configBase: "origin/main" }), "def");
    assert.equal(chooseBaseRef({ envBase: "0".repeat(40), configBase: "origin/main" }), "origin/main");
  });
});

describe("docs check", () => {
  it("fails when source changes without docs", () => {
    const repo = createRepo();
    repo.write({ "src/notes.ts": "export const a = 1;\n" });
    repo.commit("feat: notes");
    const result = checkDocs({ cwd: repo.dir, base: repo.base, config });
    assert.equal(result.errors.length, 1);
  });

  it("passes when docs change too, or tests only change", () => {
    const repo = createRepo();
    repo.write({ "src/notes.ts": "x\n", "docs/notes.md": "# Notes\n", "src/notes.test.ts": "t\n" });
    repo.commit("feat: notes with docs");
    assert.deepEqual(checkDocs({ cwd: repo.dir, base: repo.base, config }).errors, []);
    const onlyTests = createRepo();
    onlyTests.write({ "src/a.test.ts": "t\n" });
    onlyTests.commit("test: add");
    assert.deepEqual(checkDocs({ cwd: onlyTests.dir, base: onlyTests.base, config }).errors, []);
  });

  it("accepts an explicit waiver trailer with a reason, rejects an empty one", () => {
    const repo = createRepo();
    repo.write({ "src/a.ts": "x\n" });
    repo.commit("refactor: rename local variable\n\nDocs-Impact: none - internal rename, no behaviour change");
    assert.deepEqual(checkDocs({ cwd: repo.dir, base: repo.base, config }).errors, []);
    const lazy = createRepo();
    lazy.write({ "src/a.ts": "x\n" });
    lazy.commit("fix\n\nDocs-Impact: none - n/a");
    assert.equal(checkDocs({ cwd: lazy.dir, base: lazy.base, config }).errors.length, 1);
  });
});

describe("dependencies check", () => {
  const manifest = (deps) => `${JSON.stringify({ name: "x", dependencies: deps }, null, 2)}\n`;

  it("fails on a new unapproved dependency and passes once approved", () => {
    const repo = createRepo({ "package.json": manifest({ zod: "^3.0.0" }) });
    repo.write({ "package.json": manifest({ zod: "^3.0.0", "left-pad": "^1.3.0" }) });
    repo.commit("feat: add dep");
    const failing = checkDependencies({ cwd: repo.dir, base: repo.base, config });
    assert.equal(failing.errors.length, 1);
    assert.match(failing.errors[0], /left-pad/);
    repo.write({ ".framework/approved-dependencies.json": JSON.stringify({ dependencies: [{ name: "left-pad", reason: "padding", approvedBy: "@lead", date: "2026-12-07" }] }) });
    repo.commit("chore: approve");
    assert.deepEqual(checkDependencies({ cwd: repo.dir, base: repo.base, config }).errors, []);
  });

  it("rejects incomplete approvals", () => {
    const repo = createRepo({ "package.json": manifest({}) });
    repo.write({ "package.json": manifest({ a: "1" }), ".framework/approved-dependencies.json": JSON.stringify({ dependencies: [{ name: "a", reason: "" }] }) });
    repo.commit("feat");
    const result = checkDependencies({ cwd: repo.dir, base: repo.base, config });
    assert.equal(result.errors.length, 2);
  });
});

describe("secrets check", () => {
  it("detects known token shapes and honours the waiver", () => {
    assert.deepEqual(findSecrets(`const t = "${fakeGithubToken}";`), ["github-token"]);
    assert.deepEqual(findSecrets(`key=${fakeAwsKey}`), ["aws-access-key"]);
    assert.deepEqual(findSecrets(`const t = "${fakeGithubToken}"; // keel-allow-secret: test fixture`), []);
    assert.deepEqual(findSecrets("const total = computeTotal(items);"), []);
  });

  it("flags env and key files but not examples", () => {
    assert.ok(isForbiddenFile(".env"));
    assert.ok(isForbiddenFile("apps/api/.env.production"));
    assert.ok(isForbiddenFile("certs/server.pem"));
    assert.ok(!isForbiddenFile(".env.example"));
  });

  it("scans only lines added since base", () => {
    const repo = createRepo();
    const leaked = `export const token = "${fakeGithubToken}";\n`; // keel-allow-secret: runtime-built fake
    repo.write({ "src/config.ts": `// header\n${leaked}`, ".env": "A=1\n" });
    repo.commit("oops");
    const result = checkSecrets({ cwd: repo.dir, base: repo.base, config });
    assert.equal(result.errors.length, 2);
    assert.ok(result.errors.some((error) => error.includes("src/config.ts:2")), result.errors.join("\n"));
  });
});

describe("ci-policy check", () => {
  const pins = JSON.stringify({ "actions/checkout": { sha: SHA, version: "v4.3.1" } });
  const goodWorkflow = `name: CI
on:
  pull_request:
permissions:
  contents: read
jobs:
  verify:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@${SHA}
        with:
          persist-credentials: false
          fetch-depth: 0
      - run: pnpm install --frozen-lockfile
      - run: pnpm exec keel-check all
`;

  it("accepts a least-privilege pinned workflow with the required gates", () => {
    const repo = createRepo({ ".github/workflows/ci.yml": goodWorkflow, ".framework/action-pins.json": pins });
    const local = structuredClone(config);
    local.ci.requiredCommands = ["pnpm exec keel-check all"];
    assert.deepEqual(checkCiPolicy({ cwd: repo.dir, config: local }).errors, []);
  });

  it("rejects tags, write permissions, privileged events and missing gates", () => {
    const bad = goodWorkflow
      .replace(`@${SHA}`, "@v4")
      .replace("contents: read", "contents: write")
      .replace("pull_request:", "pull_request_target:")
      .replace("      - run: pnpm exec keel-check all\n", "");
    const repo = createRepo({ ".github/workflows/ci.yml": bad, ".framework/action-pins.json": pins });
    const local = structuredClone(config);
    local.ci.requiredCommands = ["pnpm exec keel-check all"];
    const errors = checkCiPolicy({ cwd: repo.dir, config: local }).errors;
    assert.equal(errors.length, 4, errors.join("\n"));
  });

  it("accepts the template flag only from GitHub's repository metadata", () => {
    const withFlag = (value) => goodWorkflow.replace("    runs-on: ubuntu-latest\n", `    runs-on: ubuntu-latest\n    env:\n      FRAMEWORK_TEMPLATE_REPOSITORY: ${value}\n`);
    const check = (workflow) => checkCiPolicy({ cwd: createRepo({ ".github/workflows/ci.yml": workflow, ".framework/action-pins.json": pins }).dir, config }).errors;
    assert.deepEqual(check(withFlag("${{ github.event.repository.is_template }}")), []);
    assert.match(check(withFlag('"true"')).join("\n"), /FRAMEWORK_TEMPLATE_REPOSITORY/);
    const stepFlag = goodWorkflow.replace("      - run: pnpm exec keel-check all\n", "      - run: pnpm exec keel-check all\n        env:\n          FRAMEWORK_TEMPLATE_REPOSITORY: true\n");
    assert.match(check(stepFlag).join("\n"), /FRAMEWORK_TEMPLATE_REPOSITORY/);
  });

  it("fails when there is no workflow at all", () => {
    const repo = createRepo();
    assert.equal(checkCiPolicy({ cwd: repo.dir, config }).errors.length, 1);
  });
});
