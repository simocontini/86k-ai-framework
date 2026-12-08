/**
 * `keel new`: copies the Keel starter into an empty folder so that an agent started from a prompt,
 * not from a repository created with "Use this template", still works inside the starter (DOC-12).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

/** GitHub repository of the starter template. */
export const STARTER_REPO = "simocontini/Keel-starter";

/** Top-level entries a fresh workspace may already contain; the starter may replace them. */
const REPLACEABLE = new Set(["README.md", "LICENSE", "replit.md", ".gitignore", ".replit", "replit.nix"]);

/** Instructions printed after the copy, written for the agent that ran the command. */
export const NEXT_STEPS = [
  "Next steps for the agent:",
  "1. This folder is now the project. Do not create another project structure or copy files from the framework repository.",
  "2. Run 'pnpm install' if it did not run here.",
  "3. Read AGENTS.md and follow .agents/skills/bootstrap-mvp/SKILL.md step by step.",
  "4. Ask the user every question in the skill and wait for the answers: product, first feature, then whether they have a design system to load.",
].join("\n");

/**
 * Builds the archive URL of a starter ref.
 * @param {string} ref branch, tag or commit
 * @returns {string}
 */
export function starterArchiveUrl(ref) {
  if (!/^[\w./-]+$/u.test(ref) || ref.includes("..")) throw new Error(`Invalid starter ref '${ref}'.`);
  return `https://codeload.github.com/${STARTER_REPO}/tar.gz/${ref}`;
}

/**
 * Lists entries of the target folder that show it already holds a project or that the copy would overwrite.
 * Hidden tool folders (for example `.git`, `.config`) are kept unless the starter ships the same entry.
 * @param {string} cwd target folder
 * @param {string[]} starterEntries top-level entries of the starter
 * @returns {string[]}
 */
export function blockingEntries(cwd, starterEntries) {
  const shipped = new Set(starterEntries);
  return fs
    .readdirSync(cwd)
    .filter((entry) => !REPLACEABLE.has(entry))
    .filter((entry) => shipped.has(entry) || !entry.startsWith("."))
    .sort();
}

/**
 * Downloads an archive over HTTPS.
 * @param {string} url archive URL
 * @returns {Promise<Buffer>}
 */
async function downloadArchive(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`Download failed (${response.status}) for ${url}.`);
  return Buffer.from(await response.arrayBuffer());
}

/**
 * Extracts a GitHub tar.gz archive, dropping its top-level folder.
 * @param {Buffer} archive archive bytes
 * @param {string} dir destination folder
 */
function extractArchive(archive, dir) {
  const file = path.join(dir, "..", `${path.basename(dir)}.tar.gz`);
  fs.writeFileSync(file, archive);
  const result = spawnSync("tar", ["-xzf", file, "-C", dir, "--strip-components=1"], { encoding: "utf8" });
  fs.rmSync(file, { force: true });
  if (result.status !== 0) throw new Error(`Could not extract the starter: ${result.stderr || result.error?.message}`);
}

/**
 * Copies the starter into an empty folder.
 * @param {string} cwd target folder
 * @param {{ ref?: string, download?: (url: string) => Promise<Buffer> }} [options] starter ref and downloader
 * @returns {Promise<string[]>} top-level entries copied
 */
export async function createFromStarter(cwd, { ref = "main", download = downloadArchive } = {}) {
  const staging = fs.mkdtempSync(path.join(os.tmpdir(), "keel-starter-"));
  try {
    extractArchive(await download(starterArchiveUrl(ref)), staging);
    const entries = fs.readdirSync(staging).sort();
    if (!entries.includes("AGENTS.md")) throw new Error(`The archive of ${STARTER_REPO}@${ref} is not the starter (no AGENTS.md).`);
    const blocking = blockingEntries(cwd, entries);
    if (blocking.length > 0) {
      throw new Error(`This folder already holds files (${blocking.join(", ")}). Run 'keel new' in an empty folder, or open a repository created from the ${STARTER_REPO} template.`);
    }
    fs.cpSync(staging, cwd, { recursive: true, force: true });
    return entries;
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
}
