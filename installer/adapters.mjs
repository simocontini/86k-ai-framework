/**
 * Adapter definitions: which files each AI tool needs so it reads the framework.
 * Sources (checked 2026-12-07): Codex, Cursor, Copilot and Replit discover skills in
 * `.agents/skills/`; Claude Code reads `CLAUDE.md` and `.claude/skills/`; Cursor reads
 * `.cursor/rules/*.mdc`; Copilot reads `.github/copilot-instructions.md`; Replit reads `replit.md`.
 * See docs/adr/0004-adapters-and-vendored-rules.md.
 */

export const TOOLS = ["claude", "codex", "replit", "cursor", "copilot"];

/** Skill directory per tool (several tools share `.agents/skills`). */
export const SKILL_DIRS = {
  claude: ".claude/skills",
  codex: ".agents/skills",
  replit: ".agents/skills",
  cursor: ".agents/skills",
  copilot: ".agents/skills",
};

export const MARKETPLACE_NAME = "86k";
export const GUARD_PLUGIN = "86k-guard";
export const FRAMEWORK_REPO = "simocontini/86k-ai-framework";
export const REPLIT_POINTER = "> Read `AGENTS.md` first: it is the project constitution (86k AI framework). Skills live in `.agents/skills/`.";

/**
 * Returns the distinct skill directories needed by the selected tools.
 * @param {string[]} tools selected tool names
 * @returns {string[]}
 */
export function skillDirsFor(tools) {
  return [...new Set(tools.map((tool) => SKILL_DIRS[tool]))].sort();
}

/**
 * Content of the Cursor always-applied rule that points to the constitution.
 * @returns {string}
 */
export function cursorRule() {
  return [
    "---",
    "description: 86k AI framework entry point",
    "alwaysApply: true",
    "---",
    "",
    "<!-- Managed by 86k sync: do not edit. -->",
    "Follow `AGENTS.md` (project constitution). Rules with IDs are in `.framework/standards/`,",
    "the workflow in `.framework/methodology/workflow.en.md`, procedures in `.agents/skills/`.",
    "Never disable a lint rule, skip a test or add a dependency without approval.",
    "",
  ].join("\n");
}

/**
 * Content of the Copilot instructions, generated from AGENTS.md so they never drift.
 * @param {string} agentsMd current AGENTS.md text
 * @returns {string}
 */
export function copilotInstructions(agentsMd) {
  const header = "<!-- Generated from AGENTS.md by `86k sync`: edit AGENTS.md, then run `86k sync`. -->\n\n";
  return `${header}${agentsMd.trimEnd()}\n`;
}

/**
 * Claude Code project settings fragment enabling the guard plugin from the framework marketplace.
 * @returns {{ extraKnownMarketplaces: object, enabledPlugins: object }}
 */
export function claudeSettingsFragment() {
  return {
    extraKnownMarketplaces: { [MARKETPLACE_NAME]: { source: { source: "github", repo: FRAMEWORK_REPO } } },
    enabledPlugins: { [`${GUARD_PLUGIN}@${MARKETPLACE_NAME}`]: true },
  };
}
