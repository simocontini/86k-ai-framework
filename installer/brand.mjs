/**
 * Brand overrides for the Keel design tokens. `keel bootstrap` writes them to the web app so the
 * whole interface takes the product colour from one value (design.accent in .framework/project.json).
 */
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_ACCENT } from "./project.mjs";

export const BRAND_FILE = "apps/web/src/shared/ui/brand.css";
const HEADER = "/* Brand overrides written by `keel bootstrap` from .framework/project.json (design.accent).";

/**
 * Builds the brand stylesheet: light values darken the accent, dark values lighten it.
 * @param {string} accent hex colour such as #2557D6
 * @returns {string} CSS text
 */
export function buildBrandCss(accent) {
  if (accent.toLowerCase() === DEFAULT_ACCENT.toLowerCase()) return `${HEADER} Default accent: no overrides. */\n`;
  const mix = (percent, base) => `color-mix(in oklab, ${accent} ${percent}%, ${base})`;
  return [
    `${HEADER} Accent ${accent}. */`,
    ":root, [data-theme=\"light\"] {",
    `  --accent: ${accent};`,
    `  --accent-hover: ${mix(82, "black")};`,
    `  --accent-text: ${mix(90, "black")};`,
    `  --accent-soft: ${mix(8, "white")};`,
    `  --accent-border: ${mix(25, "white")};`,
    `  --focus-ring: ${accent};`,
    `  --row-selected: ${mix(7, "white")};`,
    "}",
    "[data-theme=\"dark\"] {",
    `  --accent: ${mix(60, "white")};`,
    `  --accent-hover: ${mix(45, "white")};`,
    `  --accent-text: ${mix(50, "white")};`,
    `  --accent-soft: ${mix(18, "#16181c")};`,
    `  --accent-border: ${mix(35, "#16181c")};`,
    `  --focus-ring: ${mix(60, "white")};`,
    `  --row-selected: ${mix(12, "#16181c")};`,
    "}",
    "",
  ].join("\n");
}

/**
 * Writes the brand stylesheet when the project has the web app installed.
 * @param {string} projectRoot project root
 * @param {string} accent hex colour
 * @param {boolean} dryRun report without writing
 * @returns {{ path: string, action: string }[]}
 */
export function applyBrand(projectRoot, accent, dryRun) {
  const target = path.join(projectRoot, BRAND_FILE);
  if (!fs.existsSync(target) && !dryRun) return [];
  const content = buildBrandCss(accent);
  const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
  if (current === content) return [];
  if (!dryRun) fs.writeFileSync(target, content);
  return [{ path: BRAND_FILE, action: "updated" }];
}

export const INDEX_FILE = "apps/web/index.html";

/**
 * Sets the document language of the web app from the interface locale, so components pick their copy.
 * @param {string} projectRoot project root
 * @param {string} locale design.locale (it-tu, it-lei or en)
 * @param {boolean} dryRun report without writing
 * @returns {{ path: string, action: string }[]}
 */
export function applyLanguage(projectRoot, locale, dryRun) {
  const target = path.join(projectRoot, INDEX_FILE);
  if (!fs.existsSync(target)) return [];
  const current = fs.readFileSync(target, "utf8");
  const content = current.replace(/<html lang="[^"]*"/, `<html lang="${locale.slice(0, 2)}"`);
  if (current === content) return [];
  if (!dryRun) fs.writeFileSync(target, content);
  return [{ path: INDEX_FILE, action: "updated" }];
}
