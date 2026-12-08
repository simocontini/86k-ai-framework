import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import { blockingEntries, createFromStarter, NEXT_STEPS, starterArchiveUrl } from "../installer/create.mjs";

/**
 * Builds a GitHub-like tar.gz of a fake starter (one top-level folder).
 * @param {Record<string, string>} files relative path to content
 * @returns {Buffer}
 */
function starterArchive(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "keel-archive-"));
  const top = path.join(root, "Keel-starter-main");
  for (const [file, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(top, file)), { recursive: true });
    fs.writeFileSync(path.join(top, file), content);
  }
  const archive = path.join(root, "starter.tar.gz");
  spawnSync("tar", ["-czf", archive, "-C", root, "Keel-starter-main"]);
  return fs.readFileSync(archive);
}

const STARTER = { "AGENTS.md": "# AGENTS.md — 86k-mvp-starter\n", "package.json": "{}\n", "replit.md": "Read AGENTS.md\n", ".agents/skills/bootstrap-mvp/SKILL.md": "skill\n" };

/** Creates an empty target folder. */
function emptyDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), "keel-new-"));
}

describe("86k new", () => {
  it("copies the starter into an empty folder from the requested ref", async () => {
    const dir = emptyDir();
    fs.mkdirSync(path.join(dir, ".git"));
    fs.writeFileSync(path.join(dir, "replit.md"), "default workspace notes\n");
    let requested;
    const entries = await createFromStarter(dir, { ref: "v0.4.1", download: async (url) => ((requested = url), starterArchive(STARTER)) });
    assert.equal(requested, "https://codeload.github.com/simocontini/Keel-starter/tar.gz/v0.4.1");
    assert.deepEqual(entries, [".agents", "AGENTS.md", "package.json", "replit.md"]);
    assert.equal(fs.readFileSync(path.join(dir, "replit.md"), "utf8"), "Read AGENTS.md\n");
    assert.ok(fs.existsSync(path.join(dir, ".agents/skills/bootstrap-mvp/SKILL.md")));
    assert.ok(fs.existsSync(path.join(dir, ".git")));
  });

  it("refuses a folder that already holds a project and writes nothing", async () => {
    const dir = emptyDir();
    fs.writeFileSync(path.join(dir, "package.json"), '{"name":"mine"}\n');
    fs.mkdirSync(path.join(dir, "src"));
    await assert.rejects(createFromStarter(dir, { download: async () => starterArchive(STARTER) }), /already holds files \(package\.json, src\)/);
    assert.equal(fs.readFileSync(path.join(dir, "package.json"), "utf8"), '{"name":"mine"}\n');
    assert.equal(fs.existsSync(path.join(dir, "AGENTS.md")), false);
  });

  it("rejects an archive that is not the starter", async () => {
    await assert.rejects(createFromStarter(emptyDir(), { download: async () => starterArchive({ "index.js": "" }) }), /not the starter/);
  });

  it("keeps hidden tool folders and blocks visible or shipped entries", () => {
    const dir = emptyDir();
    for (const entry of [".config", ".agents", "notes"]) fs.mkdirSync(path.join(dir, entry));
    assert.deepEqual(blockingEntries(dir, [".agents", "AGENTS.md"]), [".agents", "notes"]);
  });

  it("validates the ref and tells the agent to follow the bootstrap skill", () => {
    assert.throws(() => starterArchiveUrl("../evil"), /Invalid starter ref/);
    assert.match(NEXT_STEPS, /bootstrap-mvp\/SKILL\.md/);
    assert.match(NEXT_STEPS, /design system/);
  });
});
