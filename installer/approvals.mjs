/**
 * Pre-approved dependencies of blueprints (DEP-1). A blueprint's package manifests are reviewed
 * with the framework, so `keel bootstrap` records their exact declarations in the project's
 * approvals file. The project's CODEOWNERS still review that file in the bootstrap PR.
 */
import fs from "node:fs";
import path from "node:path";
import { listFiles, readText } from "./files.mjs";

export const APPROVALS_FILE = ".framework/approved-dependencies.json";
const SECTIONS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];

/**
 * Lists the dependency declarations of a blueprint's package manifests.
 * @param {string} frameworkRoot framework package root
 * @param {string} blueprint blueprint name
 * @returns {{ name: string, section: string, spec: string }[]}
 */
export function blueprintDeclarations(frameworkRoot, blueprint) {
  const root = path.join(frameworkRoot, "blueprints", blueprint, "files");
  return listFiles(root)
    .filter((file) => /(?:^|\/)package\.json(?:\.tpl)?$/.test(file))
    .flatMap((file) => {
      const manifest = JSON.parse(fs.readFileSync(path.join(root, file), "utf8"));
      return SECTIONS.flatMap((section) => Object.entries(manifest[section] ?? {}).map(([name, spec]) => ({ name, section, spec })));
    });
}

/**
 * Builds the approval entries for blueprint declarations that the approvals list lacks.
 * @param {{ dependencies?: object[] }} approvals current approvals file
 * @param {{ blueprint: string, declarations: { name: string, section: string, spec: string }[] }[]} sources declarations per blueprint
 * @param {{ version: string, date: string }} context framework version and approval date
 * @returns {object[]} new entries
 */
export function missingApprovals(approvals, sources, { version, date }) {
  const known = new Set((approvals.dependencies ?? []).map(({ name, section, spec }) => `${name}|${section}|${spec}`));
  return sources.flatMap(({ blueprint, declarations }) => declarations
    .filter(({ name, section, spec }) => !known.has(`${name}|${section}|${spec}`))
    .map((declaration) => ({
      ...declaration,
      reason: `Installed by the Keel blueprint ${blueprint}`,
      approvedBy: `Keel framework v${version} (blueprint ${blueprint})`,
      date,
    })));
}

/**
 * Adds the blueprint approvals to the project's approvals file.
 * @param {string} projectRoot project root
 * @param {{ frameworkRoot: string, blueprints: string[], version: string, date: string, dryRun: boolean }} options context
 * @returns {{ path: string, action: string }[]}
 */
export function approveBlueprintDependencies(projectRoot, { frameworkRoot, blueprints, version, date, dryRun }) {
  const file = path.join(projectRoot, APPROVALS_FILE);
  const text = readText(file);
  if (text === null) return [];
  const approvals = JSON.parse(text);
  const sources = blueprints.map((blueprint) => ({ blueprint, declarations: blueprintDeclarations(frameworkRoot, blueprint) }));
  const added = missingApprovals(approvals, sources, { version, date });
  if (added.length === 0) return [];
  if (!dryRun) {
    const next = { ...approvals, dependencies: [...(approvals.dependencies ?? []), ...added] };
    fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  }
  return [{ path: APPROVALS_FILE, action: "updated" }];
}
