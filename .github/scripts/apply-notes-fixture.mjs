import fs from "node:fs";
import path from "node:path";
import { listFiles, writeText } from "../../installer/files.mjs";

const [source, consumer] = process.argv.slice(2);
if (!source || !consumer) throw new Error("Usage: apply-notes-fixture.mjs <fixture> <consumer>");

const current = JSON.parse(fs.readFileSync(path.join(consumer, "package.json"), "utf8"));
const template = JSON.parse(fs.readFileSync(path.join(source, "package.json.tpl"), "utf8"));
const manifest = {
  ...template,
  ...current,
  scripts: { ...template.scripts, ...current.scripts },
  devDependencies: { ...template.devDependencies, ...current.devDependencies },
};

for (const file of listFiles(source)) {
  if ([".gitignore", "package.json.tpl", "test-mappings.json"].includes(file) || file.split("/").includes("node_modules")) continue;
  const target = file.replace(/\.tpl$/, "");
  writeText(path.join(consumer, target), fs.readFileSync(path.join(source, file), "utf8"));
}

writeText(path.join(consumer, "package.json"), `${JSON.stringify(manifest, null, 2)}\n`);
const configFile = path.join(consumer, ".framework/config.json");
const config = JSON.parse(fs.readFileSync(configFile, "utf8"));
const mappings = JSON.parse(fs.readFileSync(path.join(source, "test-mappings.json"), "utf8"));
config.tests = { ...config.tests, mappings };
writeText(configFile, `${JSON.stringify(config, null, 2)}\n`);
