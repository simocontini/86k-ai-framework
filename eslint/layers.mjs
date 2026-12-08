/**
 * Layer boundaries of the ts-fullstack profile
 * (standards/core/01-architecture.md, standards/profiles/ts-fullstack/README.md).
 *
 * Each layer is a folder name found anywhere in the tree:
 *   domain/        pure rules: no framework, no I/O, no browser, no env
 *   repositories/  data access only
 *   services/      use cases: orchestrate domain + repositories, no HTTP
 *   routes/        HTTP adapter: parse, authorize, call a service, map the response
 *   features/<f>/components/  presentation: props in, markup out, no data fetching
 *   features/<f>/*Page.tsx    composition: wires the page hook to components
 *
 * ESLint does not merge options of the same rule across config objects,
 * so every layer gets one complete `@typescript-eslint/no-restricted-imports` entry.
 * Type-only imports of API clients and data-access modules are allowed (a type does not fetch
 * or query); type imports of HTTP or UI frameworks are not (they still couple the layer).
 */

/**
 * @typedef {object} LayerOptions
 * @property {string[]} [dataAccessModules] ORM / driver packages allowed only in repositories
 * @property {string[]} [httpFrameworks] HTTP server packages allowed only in routes/middlewares/app wiring
 * @property {string[]} [apiClientModules] data-fetching packages allowed only in hooks
 * @property {string[]} [uiModules] UI framework packages forbidden in domain code
 */

export const DEFAULT_LAYER_OPTIONS = {
  dataAccessModules: ["drizzle-orm", "pg", "postgres", "@prisma/client", "kysely", "knex", "mongoose", "typeorm", "sequelize", "mysql2"],
  httpFrameworks: ["express", "fastify", "koa", "hono", "@nestjs/core", "@nestjs/common"],
  apiClientModules: ["@tanstack/react-query", "axios", "swr", "ky"],
  uiModules: ["react", "react-dom", "vue", "svelte", "@angular/core"],
};

const BROWSER_AND_IO_GLOBALS = ["window", "document", "localStorage", "sessionStorage", "fetch", "process", "navigator"];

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
 * Returns the flat-config entries enforcing the layer boundaries.
 * @param {LayerOptions} [overrides]
 * @returns {import("eslint").Linter.Config[]}
 */
export function layerBoundaries(overrides = {}) {
  const options = { ...DEFAULT_LAYER_OPTIONS, ...overrides };
  const noData = restrict(modulesRegex(options.dataAccessModules), "Data access belongs in repositories/", true);
  const noHttp = restrict(modulesRegex(options.httpFrameworks), "HTTP frameworks belong in routes/ and app wiring");
  const noApiClient = restrict(modulesRegex(options.apiClientModules), "Data fetching belongs in hooks/", true);
  const noApiClientFolder = restrict("(?:^|/)(?:api-client|shared/api)(?:/|$)|^@[^/]+/api-client", "Data fetching belongs in hooks/", true);
  const noUi = restrict(modulesRegex(options.uiModules), "Domain code must not depend on a UI framework");
  const noNodeIo = restrict("^(?:node:)?(?:fs|fs/promises|http|https|net|child_process)$", "Domain code must not perform I/O");

  return [
    {
      files: ["**/domain/**"],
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
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noData,
          restrict(foldersRegex(["repositories"]), "Routes call services, never repositories", true),
        ] }],
      },
    },
    {
      files: ["**/services/**"],
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noHttp,
          restrict(foldersRegex(["routes", "middlewares"]), "Services must not depend on the HTTP layer"),
        ] }],
      },
    },
    {
      files: ["**/repositories/**"],
      rules: {
        "@typescript-eslint/no-restricted-imports": ["error", { patterns: [
          noHttp,
          restrict(foldersRegex(["routes", "middlewares", "services"]), "Repositories must not depend on outer layers"),
        ] }],
      },
    },
  ];
}
