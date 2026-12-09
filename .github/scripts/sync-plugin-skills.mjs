// Regenerates the framework skills copied into the `keel` Claude Code plugin from `skills/`.
import fs from "node:fs";
import path from "node:path";
import { writeText } from "../../installer/files.mjs";
import { copiedSkillFiles, PLUGIN_DIR, pluginSkillFiles } from "../../installer/plugin-skills.mjs";

const root = path.resolve(import.meta.dirname, "../..");
const target = path.join(root, PLUGIN_DIR, "skills");
const expected = pluginSkillFiles(root);
const keep = new Set(expected.map((file) => file.path));
for (const file of copiedSkillFiles(root).filter((name) => !keep.has(name))) fs.rmSync(path.join(target, file));
for (const file of expected) writeText(path.join(target, file.path), file.content);
console.log(`Wrote ${expected.length} skill files to ${PLUGIN_DIR}/skills.`);
