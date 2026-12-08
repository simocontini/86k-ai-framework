/** Reads per-file line counts from the coverage artifacts emitted by the test runner. */
import path from "node:path";
import { fileURLToPath } from "node:url";

function sourcePath(cwd, source) {
  const name = source.startsWith("file:") ? fileURLToPath(source) : source;
  const relative = path.relative(cwd, path.resolve(cwd, name)).split(path.sep).join("/");
  return relative && relative !== ".." && !relative.startsWith("../") && !path.isAbsolute(relative) ? relative : null;
}

function readLineData(line, file) {
  const match = /^DA:([1-9]\d*),(\d+)(?:,.*)?$/u.exec(line);
  if (!match) throw new Error(`Invalid LCOV line data for ${file}.`);
  return [Number(match[1]), Number(match[2]) > 0];
}

/**
 * Merges line hits from all LCOV records for files inside this workspace.
 * @param {string} text LCOV report
 * @param {string} cwd repository root
 * @returns {Map<string, {covered: number, total: number}>} per-file executable line counts
 */
export function readLineCoverage(text, cwd) {
  const sources = new Map();
  let active;
  for (const raw of text.split(/\r?\n/u)) {
    if (raw.startsWith("SF:")) {
      active = sourcePath(cwd, raw.slice(3));
      if (active && !sources.has(active)) sources.set(active, new Map());
    } else if (raw === "end_of_record") {
      active = null;
    } else if (active && raw.startsWith("DA:")) {
      const file = sources.get(active);
      const [line, hit] = readLineData(raw, active);
      file.set(line, Boolean(file.get(line)) || hit);
    }
  }
  return new Map([...sources].map(([file, entries]) => [
    file,
    { total: entries.size, covered: [...entries.values()].filter(Boolean).length },
  ]));
}
