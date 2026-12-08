/** Product-free directory layout and diagnostics for the TypeScript profile. */
import fs from "node:fs";
import path from "node:path";

const DIRECTORIES = {
  "apps/api/src": "Backend source and application wiring.",
  "apps/api/src/routes": "HTTP adapters that validate input and call services.",
  "apps/api/src/middleware": "Reusable HTTP authentication, validation and error mapping.",
  "apps/api/src/services": "Use cases and transaction boundaries.",
  "apps/api/src/domain": "Pure backend domain rules and their unit tests.",
  "apps/api/src/repositories": "Data access implementations and interfaces.",
  "apps/api/src/config": "Validated application configuration.",
  "apps/web/src": "Frontend source.",
  "apps/web/src/app": "Frontend composition, routing and providers.",
  "apps/web/src/features": "Feature folders containing domain, hook, component and page code.",
  "apps/web/src/shared": "Cross-feature frontend utilities and components.",
  "apps/web/src/shared/ui": "Reusable presentation components driven by props.",
  "apps/web/src/shared/api": "Frontend integration with the generated API client.",
  "apps/web/src/shared/lib": "Pure frontend utilities shared by features.",
  "packages/api-spec": "OpenAPI source and API design artifacts.",
  "packages/contracts": "Generated API types, validators and client.",
  "packages/domain-shared": "Pure domain rules shared across frontend and backend.",
  "packages/db": "Database access, migrations and schema tooling.",
  "docs/features": "Feature specifications and acceptance criteria.",
  "docs/adr": "Architecture decision records.",
  "docs/api": "Published API documentation and conventions.",
};

const LAYER_ROOTS = ["apps", "apps/api/src", "apps/web/src", "apps/web/src/shared", "packages"];

/**
 * Builds project-owned placeholder entries for the selected profile.
 * @param {string} profile active profile
 * @returns {object[]} install entries
 */
export function layoutEntries(profile) {
  if (profile !== "ts-fullstack") return [];
  return Object.entries(DIRECTORIES).map(([directory, description]) => ({
    kind: "owned",
    layout: true,
    path: `${directory}/README.md`,
    content: `${description}\n`,
  }));
}

/** Lists directories immediately under a layer root, including directory symlinks. */
function listDirectories(absolute) {
  if (!fs.statSync(absolute, { throwIfNoEntry: false })?.isDirectory()) return [];
  return fs.readdirSync(absolute, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() || entry.isSymbolicLink())
    .map((entry) => entry.name).sort();
}

/**
 * Reports missing directories and additional layers for the selected profile.
 * @param {string} projectRoot project directory
 * @param {string} profile active profile
 * @returns {{ missing: string[], unexpected: string[] }}
 */
export function inspectLayout(projectRoot, profile) {
  if (profile !== "ts-fullstack") return { missing: [], unexpected: [] };
  const expected = Object.keys(DIRECTORIES);
  const missing = expected.filter((directory) =>
    !fs.statSync(path.join(projectRoot, directory), { throwIfNoEntry: false })?.isDirectory());
  const unexpected = LAYER_ROOTS.flatMap((root) => listDirectories(path.join(projectRoot, root))
    .map((name) => `${root}/${name}`).filter((directory) => !expected.some((entry) => entry === directory || entry.startsWith(`${directory}/`))));
  return { missing, unexpected };
}
