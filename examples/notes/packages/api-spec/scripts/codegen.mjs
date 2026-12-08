import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parse } from "yaml";
import { compileContract } from "./openapi.mjs";

const schema = new URL("../openapi.yaml", import.meta.url);
const generated = new URL("../../contracts/src/generated/", import.meta.url);

function checkOutput(file, contents) {
  if (!existsSync(file) || readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== contents) {
    throw new Error("Generated Notes contract is out of date. Rerun pnpm run codegen and commit the output.");
  }
}

function run(args) {
  const shouldCheck = args[0] === "--check";
  if (args.length > 1 || (args.length === 1 && !shouldCheck)) throw new Error("Usage: pnpm run codegen [--check]");

  const output = compileContract(parse(readFileSync(schema, "utf8")));
  if (!shouldCheck) mkdirSync(generated, { recursive: true });
  for (const [name, contents] of Object.entries(output)) {
    const file = new URL(name, generated);
    if (shouldCheck) checkOutput(file, contents);
    else writeFileSync(file, contents);
  }
}

try {
  run(process.argv.slice(2));
} catch (error) {
  console.error(`OpenAPI codegen failed: ${error.message}`);
  process.exitCode = 1;
}
