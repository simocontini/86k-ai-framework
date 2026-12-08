/** Canonical application and package paths for the ts-fullstack profile. */
import fs from "node:fs";
import path from "node:path";

const PACKAGE_NAMES = ["domain-shared", "db", "contracts", "api-spec"];
const APP_ROOT = "**/apps/{api,web}/src/**";
const PACKAGE_ROOT = `**/packages/{${PACKAGE_NAMES.join(",")}}/**`;
const WORKSPACE_PATH = /(?:^|\/)(?:apps\/(?<app>api|web)\/src|packages\/(?<packageName>domain-shared|db|contracts|api-spec))(?=\/|$)/u;
const SCOPED_PACKAGE = /^(@[^/]+\/(api|web|domain-shared|db|contracts|api-spec))(?:\/(.*))?$/u;
const FEATURE_PAGE = /(?:Page|\/page)(?:\.[jt]sx?)?$/u;

export const CANONICAL_FILES = [APP_ROOT, PACKAGE_ROOT];

const API_LAYERS = {
  routes: "api-routes",
  middleware: "api-middleware",
  middlewares: "api-middleware",
  services: "api-services",
  domain: "api-domain",
  repositories: "api-repositories",
  config: "api-config",
};

const FEATURE_LAYERS = {
  domain: "web-feature-domain",
  hooks: "web-feature-hooks",
  components: "web-feature-components",
};

const SHARED_LAYERS = { api: "web-shared-api", ui: "web-shared-ui", lib: "web-shared-lib" };

export const MAPPED_FILES = [
  `**/apps/api/src/{${Object.keys(API_LAYERS).join(",")}}/**`,
  "**/apps/web/src/{app,features}/**",
  `**/apps/web/src/shared/{${Object.keys(SHARED_LAYERS).join(",")}}/**`,
  PACKAGE_ROOT,
];

/** @typedef {{ filename: string, root: string, layer: string, app?: string, feature?: string }} WorkspaceFile */

/**
 * Looks up a filesystem segment without accepting inherited object properties.
 * @param {Record<string, string>} layers known layers
 * @param {string} segment filesystem segment
 * @returns {string | undefined}
 */
function layerFor(layers, segment) {
  return Object.hasOwn(layers, segment) ? layers[segment] : undefined;
}

/**
 * Classifies the part of a path within the web source root.
 * @param {string} relative web source path
 * @returns {{ layer: string, feature?: string }}
 */
function webLayer(relative) {
  const [area, group, file, ...rest] = relative.split("/");
  if (area === "app") return { layer: "web-app" };
  if (area === "shared") return { layer: layerFor(SHARED_LAYERS, group) ?? "web-other" };
  if (area !== "features" || !group) return { layer: "web-other" };
  if (rest.length === 0 && FEATURE_PAGE.test(`/${file}`)) return { layer: "web-feature-page", feature: group };
  const layer = layerFor(FEATURE_LAYERS, file) ?? "web-feature-entry";
  return { layer, feature: group };
}

/**
 * Classifies a filesystem path relative to its containing canonical workspace.
 * @param {string} filename source or import target filename
 * @returns {WorkspaceFile | undefined}
 */
export function workspaceFile(filename) {
  const normalized = filename.replaceAll("\\", "/");
  const match = WORKSPACE_PATH.exec(normalized);
  if (!match) return undefined;
  const { app, packageName } = match.groups;
  const root = normalized.slice(0, match.index);
  const relative = normalized.slice(match.index + match[0].length).replace(/^\//u, "");
  const file = { filename: normalized, root, app };
  if (packageName) return { ...file, layer: packageName };
  if (app === "web") return { ...file, ...webLayer(relative) };
  return { ...file, layer: layerFor(API_LAYERS, relative.split("/")[0]) ?? "api-other" };
}

/**
 * Returns the declared package name when a workspace manifest exists.
 * @param {string} workspace package or app directory
 * @returns {string | undefined}
 */
function packageNameAt(workspace) {
  const manifest = path.join(workspace, "package.json");
  if (!fs.existsSync(manifest)) return undefined;
  return JSON.parse(fs.readFileSync(manifest, "utf8")).name;
}

/**
 * Maps a scoped workspace package specifier to its conventional source path.
 * @param {string} specifier module to resolve
 * @param {string} root workspace root
 * @returns {string | undefined}
 */
function scopedTarget(specifier, root) {
  const match = SCOPED_PACKAGE.exec(specifier);
  if (!match) return undefined;
  const [, specifierName, name, subpath = ""] = match;
  const app = name === "api" || name === "web";
  const workspace = path.posix.join(root, app ? "apps" : "packages", name);
  const declaredName = packageNameAt(workspace);
  if (declaredName && declaredName !== specifierName) return undefined;
  return path.posix.join(workspace, "src", subpath.replace(/^src\//u, ""));
}

/**
 * Resolves a represented import into the workspace layout, including local app aliases.
 * @param {WorkspaceFile} source importing file
 * @param {string} specifier import text
 * @param {string | undefined} resolvedFile typed resolution, when available
 * @returns {WorkspaceFile | undefined}
 */
export function workspaceTarget(source, specifier, resolvedFile) {
  if (resolvedFile) return workspaceFile(resolvedFile);
  if (specifier === "." || specifier === ".." || /^\.\.?\//u.test(specifier)) {
    return workspaceFile(path.posix.join(path.posix.dirname(source.filename), specifier));
  }
  if (source.app && /^(?:@|~)\//u.test(specifier)) {
    return workspaceFile(path.posix.join(source.root, "apps", source.app, "src", specifier.slice(2)));
  }
  const scoped = scopedTarget(specifier, source.root);
  return scoped ? workspaceFile(scoped) : undefined;
}
