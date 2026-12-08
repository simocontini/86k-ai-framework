import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const backendReport = "coverage/node.lcov";
const frontendReport = "coverage/ui/lcov.info";
const vitestBin = fileURLToPath(new URL("./vitest.mjs", import.meta.resolve("vitest/package.json")));

function runTestStep(args) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

mkdirSync("coverage", { recursive: true });
runTestStep([
  "--experimental-test-coverage", "--test",
  "--test-reporter=spec", "--test-reporter-destination=stdout",
  "--test-reporter=lcov", `--test-reporter-destination=${backendReport}`,
  "--test-coverage-include=apps/**", "--test-coverage-include=packages/**",
  "--test-coverage-exclude=**/generated/**",
  "apps/**/*.test.ts", "packages/**/*.test.ts",
]);
runTestStep([vitestBin, "run", "--coverage.enabled", "--coverage.provider=v8",
  "--coverage.include=apps/web/src/**/*.tsx", "--coverage.reporter=lcov", "--coverage.reportsDirectory=coverage/ui",
  "NotesPage.test.tsx", "NoteList.test.tsx",
]);
writeFileSync("coverage/lcov.info", [backendReport, frontendReport].map((file) => readFileSync(file, "utf8")).join("\n"));
runTestStep(["scripts/report-routes.mjs"]);
