/**
 * Test helpers: disposable git repositories.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Creates an empty git repository in a temp dir with one base commit.
 * @param {Record<string, string>} files initial files (path -> content)
 * @returns {{ dir: string, write: (files: Record<string, string>) => void, commit: (message: string) => void, base: string }}
 */
export function createRepo(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "keel-check-"));
  const run = (...args) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim();
  run("init", "-q", "-b", "main");
  run("config", "user.email", "test@example.invalid");
  run("config", "user.name", "Test");
  run("config", "commit.gpgsign", "false");
  const write = (entries) => {
    for (const [file, content] of Object.entries(entries)) {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), content);
    }
  };
  const commit = (message) => {
    run("add", "-A");
    run("commit", "-q", "--allow-empty", "-m", message);
  };
  write({ "README.md": "# repo\n", ...files });
  commit("base");
  return { dir, write, commit, base: run("rev-parse", "HEAD") };
}
