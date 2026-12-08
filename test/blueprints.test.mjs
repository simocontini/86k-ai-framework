import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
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

  it("keeps a removed notes example out of status and sync while refreshing managed rules", () => {
    const dir = createProject();
    const rules = ".framework/standards/core/01-architecture.md";
    const removed = [
      "apps/api/src/domain/access.ts",
      "apps/api/src/domain/errors.ts",
      "apps/api/src/domain/note.ts",
      "apps/api/src/integration/notes-http.test.ts",
      "apps/api/src/integration/notes-routes.test.ts",
      "apps/api/src/lib/http.ts",
      "apps/api/src/lib/session.ts",
      "apps/api/src/repositories/note-repository.ts",
      "apps/api/src/routes/notes-http.ts",
      "apps/api/src/routes/notes.ts",
      "apps/api/src/services/note-service.test.ts",
      "apps/api/src/services/note-service.ts",
      "apps/web/src/features/notes/NotesPage.tsx",
      "apps/web/src/features/notes/components/NoteList.tsx",
      "apps/web/src/features/notes/domain/note-view.test.ts",
      "apps/web/src/features/notes/domain/note-view.ts",
      "apps/web/src/features/notes/hooks/useNotes.ts",
      "apps/web/src/shared/api/client.test.ts",
      "apps/web/src/shared/api/client.ts",
      "packages/api-spec/openapi.yaml",
      "packages/api-spec/scripts/codegen.mjs",
      "packages/api-spec/scripts/openapi.mjs",
      "packages/api-spec/src/generated/notes-contract.d.mts",
      "packages/api-spec/src/generated/notes-contract.mjs",
      "packages/api-spec/src/notes-schema.test.ts",
      "packages/api-spec/src/notes-schema.ts",
      "packages/api-spec/test/contract.test.ts",
      "packages/notes-domain/package.json",
      "packages/notes-domain/src/domain/note-title.test.ts",
      "packages/notes-domain/src/domain/note-title.ts",
      "packages/db/migrations/0001_create_notes.sql",
      "docs/features/notes.md",
      "docs/features/notes.it.md",
    ];
    execFileSync(process.execPath, [BIN, "init", "--blueprints", "ts-fullstack-skeleton"], { cwd: dir });
    for (const file of removed) fs.unlinkSync(path.join(dir, file));
    const status = execFileSync(process.execPath, [BIN, "status"], { cwd: dir, encoding: "utf8" });
    assert.match(status, /In sync/);

    fs.writeFileSync(path.join(dir, "README.md"), "# My product\n");
    const originalRules = fs.readFileSync(path.join(dir, rules), "utf8");
    fs.appendFileSync(path.join(dir, rules), "\nStale wording.\n");
    execFileSync(process.execPath, [BIN, "sync"], { cwd: dir });

    assert.ok(removed.every((file) => !exists(dir, file)));
    assert.equal(fs.readFileSync(path.join(dir, "README.md"), "utf8"), "# My product\n");
    assert.equal(fs.readFileSync(path.join(dir, rules), "utf8"), originalRules);
    assert.deepEqual(readLock(dir).blueprints, ["ts-fullstack-skeleton"]);
    assert.deepEqual(verify(dir), []);
  });

  it("leaves previously installed blueprint files alone when adding another blueprint", () => {
    const dir = createProject();
    const notes = "apps/api/src/routes/notes.ts";
    execFileSync(process.execPath, [BIN, "init", "--blueprints", "ts-fullstack-skeleton"], { cwd: dir });
    fs.unlinkSync(path.join(dir, notes));
    fs.writeFileSync(path.join(dir, "README.md"), "# My product\n");
    execFileSync(process.execPath, [BIN, "add", "iac-adr", "--force"], { cwd: dir });
    assert.ok(exists(dir, "docs/adr/0001-production-platform.md"));
    assert.ok(!exists(dir, notes));
    assert.equal(fs.readFileSync(path.join(dir, "README.md"), "utf8"), "# My product\n");
  });

  it("preserves removal when refreshing an installation through the public installer", () => {
    const dir = createProject();
    const noteRoute = "apps/api/src/routes/notes.ts";
    install(dir, { blueprints: ["ts-fullstack-skeleton"] });
    fs.unlinkSync(path.join(dir, noteRoute));
    install(dir, readLock(dir));
    assert.ok(!exists(dir, noteRoute));
    assert.deepEqual(verify(dir), []);
  });

  it("merges an existing manifest without overwriting conflicting values, even with force", () => {
    const dir = createProject();
    const root = path.join(dir, "package.json");
    const existing = {
      name: "@team/demo-app",
      packageManager: "pnpm@10.27.0",
      scripts: { lint: "eslint apps", preview: "node preview.mjs" },
      engines: { pnpm: ">=10" },
      devDependencies: { "@86k/ai-framework": "file:./framework.tgz", typescript: "~5.9.3" },
    };
    fs.writeFileSync(root, JSON.stringify(existing));
    const args = [BIN, "init", "--blueprints", "ts-fullstack-skeleton", "--force"];
    const preview = spawnSync(process.execPath, [...args, "--dry-run"], { cwd: dir, encoding: "utf8" });
    assert.equal(preview.status, 0, preview.stderr);
    assert.match(preview.stderr, /package\.json.*scripts\.lint/);
    assert.deepEqual(JSON.parse(fs.readFileSync(root, "utf8")), existing);

    const result = spawnSync(process.execPath, args, { cwd: dir, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /package\.json.*packageManager/);
    assert.match(result.stderr, /package\.json.*devDependencies\.@86k\/ai-framework/);
    const merged = JSON.parse(fs.readFileSync(root, "utf8"));
    assert.equal(merged.name, existing.name);
    assert.equal(merged.packageManager, existing.packageManager);
    assert.equal(merged.type, "module");
    assert.equal(merged.scripts.lint, existing.scripts.lint);
    assert.equal(merged.scripts.preview, existing.scripts.preview);
    assert.match(merged.scripts.typecheck, /tsc/);
    assert.deepEqual(merged.engines, { pnpm: ">=10", node: ">=22.18" });
    assert.equal(merged.devDependencies["@86k/ai-framework"], "file:./framework.tgz");
    assert.match(merged.devDependencies.eslint, /9\./);
    const api = JSON.parse(fs.readFileSync(path.join(dir, "apps/api/package.json"), "utf8"));
    assert.equal(api.name, "@demo-app/api");
    assert.equal(api.dependencies["@demo-app/notes-domain"], "workspace:*");
  });

  it("derives a usable package name when the empty project directory has spaces", () => {
    const dir = path.join(createProject(), "Example App");
    fs.mkdirSync(dir);
    install(dir, { blueprints: ["ts-fullstack-skeleton"] });
    const root = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    assert.equal(root.name, "example-app");
  });

  it("has no pending migrations after the last sample migration disappears from a checkout", () => {
    const dir = createProject();
    install(dir, { blueprints: ["ts-fullstack-skeleton", "ci-contract-db"] });
    fs.unlinkSync(path.join(dir, "packages/db/migrations/0001_create_notes.sql"));
    fs.rmdirSync(path.join(dir, "packages/db/migrations"));
    const result = spawnSync(process.execPath, ["packages/db/src/migrate.ts"], {
      cwd: dir,
      env: { ...process.env, DATABASE_URL: "postgresql://127.0.0.1:1/unused" },
      encoding: "utf8",
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stderr, /No pending migrations/);
  });

  it("ships CI workflows that pass the ci-policy gate with the template pins", () => {
    const pins = JSON.parse(fs.readFileSync(path.join(FRAMEWORK_ROOT, "templates/framework/action-pins.json"), "utf8"));
    const file = path.join(FRAMEWORK_ROOT, "blueprints/ci-contract-db/files/.github/workflows/contract-and-db.yml");
    const workflow = parseWorkflow(fs.readFileSync(file, "utf8"));
    assert.deepEqual(checkWorkflow(workflow, { pins, allowedEvents: DEFAULT_CONFIG.ci.allowedEvents }, "contract-and-db.yml"), []);
  });

  it("ships a skeleton that is clean under the typed preset", async () => {
    const cwd = path.join(FRAMEWORK_ROOT, "blueprints/ts-fullstack-skeleton/files");
    const eslint = new ESLint({ cwd, overrideConfigFile: true, overrideConfig: createConfig({ typed: true, tsconfigRootDir: cwd }) });
    const results = await eslint.lintFiles(["**/*.{ts,tsx}"]);
    assert.ok(results.length >= 15, `linted ${results.length} files`);
    const messages = results.flatMap((result) => result.messages.map((message) => (
      `${path.relative(cwd, result.filePath)}:${message.line ?? 0} ${message.ruleId ?? message.message}`
    )));
    assert.deepEqual(messages, []);
  });

  it("asks before infrastructure changes from a session (INF-5)", () => {
    for (const command of ["terraform apply", "tofu destroy -auto-approve", "pulumi up --yes", "kubectl delete ns prod"]) {
      assert.equal(decideBash(command)?.decision, "ask", command);
    }
    assert.equal(decideBash("terraform plan"), null);
  });
});
