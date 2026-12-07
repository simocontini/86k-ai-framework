/**
 * File-system helpers for the installer (read, hash, list, write).
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * SHA-256 of a text, hex encoded.
 * @param {string} text content
 * @returns {string}
 */
export function sha256(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

/**
 * Reads a UTF-8 file or returns null when it does not exist.
 * @param {string} file absolute path
 * @returns {string | null}
 */
export function readText(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
}

/**
 * Writes a file, creating parent directories.
 * @param {string} file absolute path
 * @param {string} content text
 */
export function writeText(file, content) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

/**
 * Lists files under a directory recursively, as paths relative to it, sorted.
 * @param {string} dir absolute directory
 * @returns {string[]}
 */
export function listFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
}
