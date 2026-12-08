#!/usr/bin/env node
// PostToolUse(Edit|Write|MultiEdit): lint the edited file with the project's ESLint.
// Exit 2 shows the findings to Claude so it fixes them right away; any other problem is silent.
import { spawnSync } from "node:child_process";
import path from "node:path";
import { readPayload } from "./read-stdin.mjs";

const LINTABLE = /\.(?:[cm]?[jt]sx?)$/;
const payload = await readPayload();
const file = String(payload.tool_input?.file_path ?? "");
const projectDir = process.env.CLAUDE_PROJECT_DIR || payload.cwd || process.cwd();

if (LINTABLE.test(file)) {
  const run = spawnSync("npx", ["--no-install", "eslint", "--no-warn-ignored", "--format", "stylish", path.resolve(projectDir, file)], {
    cwd: projectDir,
    encoding: "utf8",
    timeout: 80_000,
  });
  if (run.status === 1) {
    process.stderr.write(`[keel-guard] ESLint found framework violations in ${file}. Fix them now (do not disable rules):\n${run.stdout}`);
    process.exit(2);
  }
}
