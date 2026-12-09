#!/usr/bin/env node
// SessionStart: add one line of context on where the folder is in the Keel workflow.
// Reads only the project folder, never the network; any problem stays silent so a session always starts.
import fs from "node:fs";
import path from "node:path";
import { classifyProject, hookOutput, sessionHint } from "./session-state.mjs";

/**
 * Reads a JSON file, or null when it is missing or invalid.
 * @param {string} file path
 * @returns {any}
 */
function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/**
 * Collects the facts classifyProject needs.
 * @param {string} root project folder
 * @returns {{ entries: string[], hasLock: boolean, bootstrapped: boolean, packageName: string | null }}
 */
function readFacts(root) {
  const project = readJson(path.join(root, ".framework/project.json"));
  const manifest = readJson(path.join(root, "package.json"));
  return {
    entries: fs.readdirSync(root),
    hasLock: fs.existsSync(path.join(root, ".framework/lock.json")),
    bootstrapped: typeof project?.bootstrap?.completedAt === "string",
    packageName: typeof manifest?.name === "string" ? manifest.name : null,
  };
}

try {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  process.stdout.write(hookOutput(sessionHint(classifyProject(readFacts(root)))));
} catch {
  // A hint is optional: never block the session.
}
