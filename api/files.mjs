/** Reads the canonical spec and manages the generated output directory. */
import fs from "node:fs";
import path from "node:path";
import { parseContract } from "./contract.mjs";

export const SPEC_PATH = "packages/api-spec/openapi.yaml";
export const GENERATED_PATH = "packages/contracts/src/generated";

/**
 * Writes or verifies the generated API artifacts.
 * @param {string} cwd consumer directory
 * @param {object} options mode and optional parsed document
 * @param {boolean} [options.check] compare without writing
 * @param {object} [options.document] parsed spec
 * @returns {Promise<number>} number of generated files
 */
export async function syncContract(cwd, { check = false, document } = {}) {
  const { generateContract } = await import("./codegen.mjs");
  const spec = document ?? parseContract(fs.readFileSync(path.join(cwd, SPEC_PATH), "utf8"));
  const files = await generateContract(spec);
  const output = path.join(cwd, GENERATED_PATH);
  if (!check) fs.mkdirSync(output, { recursive: true });
  for (const [name, content] of Object.entries(files)) updateFile(path.join(output, name), content, check);
  if (check) rejectExtraOutputs(output, files);
  return Object.keys(files).length;
}

/** Reads with normalized EOL and reports actionable generated file drift. */
function updateFile(file, content, check) {
  if (!check) {
    fs.writeFileSync(file, content);
    return;
  }
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== content) {
    throw new Error(`${path.basename(file)} is missing or stale. Run 'keel codegen' and commit the artifacts.`);
  }
}

/** Ensures that old generated implementations cannot survive a contract migration silently. */
function rejectExtraOutputs(output, files) {
  const unexpected = fs.readdirSync(output).filter((name) => !Object.hasOwn(files, name));
  if (unexpected.length > 0) throw new Error(`Unexpected files in ${GENERATED_PATH}: ${unexpected.join(", ")}. Remove obsolete outputs.`);
}
