/**
 * Layer boundaries of the ts-fullstack profile
 * (standards/core/01-architecture.md, standards/profiles/ts-fullstack/README.md).
 *
 * Canonical workspace files use the dependency map and layer-specific external guards.
 * Conventional paths outside the workspace layout keep the generic folder guards.
 */
import { CANONICAL_FILES, MAPPED_FILES } from "./workspace-layers.mjs";

/**
 * @typedef {object} LayerOptions
 * @property {string[]} [dataAccessModules] ORM / driver packages allowed only in repositories
 * @property {string[]} [httpFrameworks] HTTP server packages allowed only in routes/middlewares/app wiring
 * @property {string[]} [apiClientModules] data-fetching packages allowed only in hooks
 * @property {string[]} [uiModules] UI framework packages forbidden in domain code
 * @property {string[]} [uiPrimitiveModules] headless primitive packages allowed only in shared/ui
 */

export const DEFAULT_LAYER_OPTIONS = {
  dataAccessModules: ["drizzle-orm", "pg", "postgres", "@prisma/client", "kysely", "knex", "mongoose", "typeorm", "sequelize", "mysql2"],
  httpFrameworks: ["express", "fastify", "koa", "hono", "@nestjs/core", "@nestjs/common"],
  apiClientModules: ["@tanstack/react-query", "axios", "swr", "ky"],
  uiModules: ["react", "react-dom", "vue", "svelte", "@angular/core"],
  uiPrimitiveModules: ["radix-ui", "@radix-ui", "@base-ui-components/react", "@base-ui/react", "react-aria-components"],
};

const BROWSER_AND_IO_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "fetch", "process", "navigator"];
const WEB = "**/apps/web/src";
const API = "**/apps/api/src";

/**
 * Builds a regex that matches a list of package names and their subpaths.
 * @param {string[]} modules package names
 * @returns {string}
 */
export function modulesRegex(modules) {
  const escaped = modules.map((name) => name.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&"));
  return `^(?:${escaped.join("|")})(?:/.*)?$`;
}

/**
 * Builds a regex that matches relative/aliased imports reaching into the given folders.
 * @param {string[]} folders layer folder names
 * @returns {string}
 */
export function foldersRegex(folders) {
  return `(?:^|/)(?:${folders.join("|")})(?:/|$)`;
}

/**
 * Builds one `no-restricted-imports` restriction.
 * @param {string} regex pattern matched against the import specifier
 * @param {string} message explanation shown to the developer
 * @param {boolean} [allowTypeImports=false] accept `import type` from the restricted modules
 * @returns {{ regex: string, message: string, allowTypeImports: boolean }}
 */
function restrict(regex, message, allowTypeImports = false) {
  return { regex, message: `${message} (standards/core/01-architecture.md)`, allowTypeImports };
}

/**
 * Creates reusable third-party library and platform restrictions.
 * @param {Required<LayerOptions>} options external module names
 * @returns {Record<string, ReturnType<typeof restrict>>}
 */
function externalRestrictions(options) {
  return {
    noData: restrict(modulesRegex(options.dataAccessModules), "Data access belongs in repositories/", true),
    noHttp: restrict(modulesRegex(options.httpFrameworks), "HTTP frameworks belong in routes/ and app wiring"),
    noApiClient: restrict(modulesRegex(options.apiClientModules), "Data fetching belongs in hooks/", true),
    noApiClientFolder: restrict("(?:^|/)(?:api-client|shared/api)(?:/|$)|^@[^/]+/api-client", "Data fetching belongs in hooks/", true),
    noUi: restrict(modulesRegex(options.uiModules), "Domain code must not depend on a UI framework"),
    noNodeIo: restrict("^(?:node:)?(?:fs|fs/promises|http|https|net|child_process)$", "Domain code must not perform I/O"),
    noPrimitiveModules: restrict(modulesRegex(options.uiPrimitiveModules), "UI primitives are wrapped in shared/ui; import the shared component instead (UI-1)"),
    noPrimitiveFolder: restrict("(?:^|/)shared/ui/primitives(?:/|$)", "shadcn primitives are internal to shared/ui; import the shared component instead (UI-1)", true),
  };
}

/**
 * Keeps generic folder-based restrictions for projects outside the canonical layout.
 * @param {ReturnType<typeof externalRestrictions>} guards third-party and platform restrictions
 * @returns {import("eslint").Linter.Config[]}
 */
function genericLayerBoundaries(guards) {
  const { noData, noHttp, noApiClient, noApiClientFolder, noUi, noNodeIo } = guards;
  return [
    {
      files: ["**/domain/**"],
      ignores: MAPPED_FILES,
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noUi, noData, noHttp, noApiClient, noApiClientFolder, noNodeIo,
          restrict(foldersRegex(["hooks", "components", "routes", "services", "repositories"]), "Domain code must not import outer layers"),
        ] }],
        "no-restricted-globals": ["error", ...BROWSER_AND_IO_GLOBALS.map((name) => ({
          name, message: "Domain code is pure: pass this value in as a parameter (standards/core/01-architecture.md)",
        }))],
      },
    },
    {
      files: ["**/features/*/components/**", "**/shared/ui/**", "**/features/*/*Page.{tsx,jsx}"],
      ignores: MAPPED_FILES,
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noData, noHttp, noApiClient, noApiClientFolder,
          restrict(foldersRegex(["repositories", "services", "routes"]), "Presentation must receive data through props or the page hook", true),
        ] }],
        "no-restricted-globals": ["error", { name: "fetch", message: "Fetch data in hooks/ (standards/core/01-architecture.md)" }],
      },
    },
    {
      files: ["**/routes/**"],
      ignores: MAPPED_FILES,
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noData,
          restrict(foldersRegex(["repositories"]), "Routes call services, never repositories", true),
        ] }],
      },
    },
    {
      files: ["**/services/**"],
      ignores: MAPPED_FILES,
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noHttp,
          restrict(foldersRegex(["routes", "middlewares"]), "Services must not depend on the HTTP layer"),
        ] }],
      },
    },
    {
      files: ["**/repositories/**"],
      ignores: MAPPED_FILES,
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noHttp,
          restrict(foldersRegex(["routes", "middlewares", "services"]), "Repositories must not depend on outer layers"),
        ] }],
      },
    },
  ];
}

/**
 * Builds a complete external-guard config for the listed workspace paths.
 * @param {string[]} files files to guard
 * @param {ReturnType<typeof restrict>[]} patterns restricted import patterns
 * @param {{ name: string, message: string }[]} [globals] restricted globals
 * @returns {import("eslint").Linter.Config}
 */
function guardLayers(files, patterns, globals = []) {
  return {
    files,
    rules: {
      "@typescript-eslint/no-restricted-imports": ["error", { patterns }],
      ...(globals.length > 0 ? { "no-restricted-globals": ["error", ...globals] } : {}),
    },
  };
}

/**
 * Adds external library and platform guards appropriate to each canonical layer.
 * @param {ReturnType<typeof externalRestrictions>} guards third-party and platform restrictions
 * @returns {import("eslint").Linter.Config[]}
 */
function canonicalLayerBoundaries(guards) {
  const { noData, noHttp, noApiClient, noApiClientFolder, noUi, noNodeIo, noPrimitiveModules, noPrimitiveFolder } = guards;
  const pure = [noData, noHttp, noApiClient, noApiClientFolder, noUi, noNodeIo];
  const noPrimitives = [noPrimitiveModules, noPrimitiveFolder];
  const pureGlobals = BROWSER_AND_IO_GLOBALS.map((name) => ({ name, message: "Pass this value as a parameter in pure code (ARC-1)." }));
  const uiGlobals = [{ name: "fetch", message: "Fetch data in hooks through shared/api (ARC-5)." }];
  return [
    { files: CANONICAL_FILES, rules: { "keel/layer-imports": "error", "keel/config-env": "error" } },
    guardLayers([`${API}/{routes,middleware,middlewares}/**`], [noData]),
    guardLayers([`${API}/{services,config}/**`], [noData, noHttp]),
    guardLayers([`${API}/repositories/**`], [noHttp]),
    guardLayers([`${WEB}/app/**`, `${WEB}/features/*/hooks/**`, `${WEB}/shared/api/**`], [noData, noHttp, ...noPrimitives]),
    guardLayers([
      `${WEB}/features/*/components/**`, `${WEB}/features/*/{*Page,page}.{tsx,jsx,ts,js}`,
    ], [noData, noHttp, noApiClient, noApiClientFolder, ...noPrimitives], uiGlobals),
    guardLayers([`${WEB}/shared/ui/**`], [noData, noHttp, noApiClient, noApiClientFolder], uiGlobals),
    guardLayers([`${API}/domain/**`, `${WEB}/features/*/domain/**`, `${WEB}/shared/lib/**`, "**/packages/domain-shared/**"], [...pure, ...noPrimitives], pureGlobals),
  ];
}

/**
 * Returns the flat-config entries enforcing generic and canonical layer boundaries.
 * @param {LayerOptions} [overrides] external module lists
 * @returns {import("eslint").Linter.Config[]}
 */
export function layerBoundaries(overrides = {}) {
  const guards = externalRestrictions({ ...DEFAULT_LAYER_OPTIONS, ...overrides });
  return [...genericLayerBoundaries(guards), ...canonicalLayerBoundaries(guards)];
}
