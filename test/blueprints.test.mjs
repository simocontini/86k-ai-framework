import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";
import { DEFAULT_CONFIG } from "../checks/index.mjs";
import { checkWorkflow, parseWorkflow } from "../checks/ci-policy.mjs";
import { BLUEPRINTS, FRAMEWORK_ROOT, install, listBlueprints, readLock, verify } from "../installer/index.mjs";
import { createConfig } from "../eslint/index.mjs";
import { decideBash } from "../plugins/86k-guard/scripts/policy.mjs";

const BIN = path.join(FRAMEWORK_ROOT, "bin/86k.mjs");

/**
 * Creates an empty project directory with a package.json.
 * @returns {string}
 */
function createProject() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "86k-bp-"));
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "demo-app" }));
  return dir;
}

const exists = (dir, file) => fs.existsSync(path.join(dir, file));

describe("blueprints", () => {
  it("lists every blueprint with a description", () => {
    assert.deepEqual(BLUEPRINTS, ["ci-contract-db", "devcontainer", "iac-adr", "ts-fullstack-skeleton"]);
    for (const { description } of listBlueprints()) assert.ok(description.length > 20);
  });

  it("installs blueprint files as project-owned, strips .tpl and renders placeholders", () => {
    const dir = createProject();
    install(dir, { blueprints: ["devcontainer", "ts-fullstack-skeleton"] });
    assert.ok(exists(dir, ".devcontainer/devcontainer.json"));
    assert.ok(exists(dir, "apps/api/src/domain/note.ts"));
    assert.ok(exists(dir, "packages/notes-domain/src/domain/note-title.ts"));
    assert.ok(exists(dir, "apps/api/package.json"));
    assert.ok(!exists(dir, "apps/api/package.json.tpl"));
    assert.match(fs.readFileSync(path.join(dir, "apps/api/package.json"), "utf8"), /"@demo-app\/api"/);
    // the existing root package.json is project-owned: never overwritten without --force
    assert.equal(JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8")).name, "demo-app");
    assert.deepEqual(readLock(dir).blueprints, ["devcontainer", "ts-fullstack-skeleton"]);
    assert.deepEqual(verify(dir), []);
  });

  it("rejects unknown blueprints", () => {
    assert.throws(() => install(createProject(), { blueprints: ["kubernetes"] }), /Unknown blueprint/);
  });

  it("adds blueprints to an installed project through the CLI", () => {
    const dir = createProject();
    execFileSync("node", [BIN, "init", "--tools", "claude"], { cwd: dir });
    execFileSync("node", [BIN, "add", "iac-adr"], { cwd: dir });
    assert.ok(exists(dir, "docs/adr/0001-production-platform.md"));
    assert.deepEqual(readLock(dir).blueprints, ["iac-adr"]);
    assert.deepEqual(readLock(dir).tools, ["claude"]);
    assert.match(execFileSync("node", [BIN, "blueprints"], { encoding: "utf8" }), /ts-fullstack-skeleton/);
  });

  it("ships CI workflows that pass the ci-policy gate with the template pins", () => {
    const pins = JSON.parse(fs.readFileSync(path.join(FRAMEWORK_ROOT, "templates/framework/action-pins.json"), "utf8"));
    const file = path.join(FRAMEWORK_ROOT, "blueprints/ci-contract-db/files/.github/workflows/contract-and-db.yml");
    const workflow = parseWorkflow(fs.readFileSync(file, "utf8"));
    assert.deepEqual(checkWorkflow(workflow, { pins, allowedEvents: DEFAULT_CONFIG.ci.allowedEvents }, "contract-and-db.yml"), []);
  });

  it("ships a skeleton that is clean under the strict preset", async () => {
    const cwd = path.join(FRAMEWORK_ROOT, "blueprints/ts-fullstack-skeleton/files");
    const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: createConfig() });
    const results = await eslint.lintFiles(["**/*.{ts,tsx}"]);
    assert.ok(results.length >= 15, `linted ${results.length} files`);
    const messages = results.flatMap((result) => result.messages.map((message) => `${path.relative(cwd, result.filePath)}:${message.line} ${message.ruleId}`));
    assert.deepEqual(messages, []);
  });

  it("asks before infrastructure changes from a session (INF-5)", () => {
    for (const command of ["terraform apply", "tofu destroy -auto-approve", "pulumi up --yes", "kubectl delete ns prod"]) {
      assert.equal(decideBash(command)?.decision, "ask", command);
    }
    assert.equal(decideBash("terraform plan"), null);
  });
});
