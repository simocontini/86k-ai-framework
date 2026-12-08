/** API design-first gate. Validates the spec, generated files, route inventory and compatibility. */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { parseContract, validateContract } from "../api/contract.mjs";
import { SPEC_PATH, syncContract } from "../api/files.mjs";
import { compareRouteManifest, ROUTE_REPORT } from "../api/routes.mjs";
import { git, showFile, trackedFiles } from "./lib/git.mjs";
import { createResult } from "./result.mjs";

const ROUTE_SOURCE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const ROUTE_TEST = /\.(?:test|spec)\.[^.]+$|\/(?:test|tests|__tests__)\//;

/** Runs the pinned CLI with external references disabled. */
function runOasdiff(cwd, argv, binary) {
  const command = binary ?? process.env.FRAMEWORK_OASDIFF ?? "oasdiff";
  const result = spawnSync(command, [...argv, "--allow-external-refs=false"], { cwd, encoding: "utf8", timeout: 60_000 });
  if (result.error?.code === "ENOENT") throw new Error("Install oasdiff 1.42.0 and set FRAMEWORK_OASDIFF or add it to PATH.");
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error((result.stderr || result.stdout || "oasdiff failed.").trim());
}

function readRouteReport(cwd) {
  if (trackedFiles(cwd, [ROUTE_REPORT]).length > 0) throw new Error(`Keep ${ROUTE_REPORT} untracked and regenerate it from the real router in integration tests.`);
  const report = path.join(cwd, ROUTE_REPORT);
  if (!fs.existsSync(report)) throw new Error(`Missing ${ROUTE_REPORT}. Run the integration tests that enumerate the real backend registrations.`);
  return JSON.parse(fs.readFileSync(report, "utf8"));
}

function checkAbsentSpec(cwd, earlier) {
  const hasRoutes = trackedFiles(cwd, ["apps/api/src/routes"]).some((file) => ROUTE_SOURCE.test(file) && !ROUTE_TEST.test(file));
  if (earlier !== null || hasRoutes || fs.existsSync(path.join(cwd, ROUTE_REPORT))) {
    throw new Error(`Missing ${SPEC_PATH}. Add or restore the API contract before registering backend routes.`);
  }
}

/**
 * Validates a qualifying project's canonical OpenAPI contract and its JavaScript/TypeScript outputs.
 * @param {{cwd: string, base: string, apiDiffBinary?: string}} context check context
 * @returns {Promise<import("./result.mjs").CheckResult>} result
 */
export async function checkApi({ cwd, base, apiDiffBinary }) {
  const result = createResult("api");
  try {
    const mergeBase = git(["merge-base", base, "HEAD"], cwd);
    const earlier = showFile(mergeBase, SPEC_PATH, cwd);
    const file = path.join(cwd, SPEC_PATH);
    if (!fs.existsSync(file)) {
      checkAbsentSpec(cwd, earlier);
      result.notes.push("No API contract or registered routes.");
      return result;
    }
    const source = fs.readFileSync(file, "utf8");
    const { document, operations } = validateContract(parseContract(source));
    runOasdiff(cwd, ["validate", SPEC_PATH], apiDiffBinary);
    await syncContract(cwd, { check: true, document });
    if (operations.length > 0 || fs.existsSync(path.join(cwd, ROUTE_REPORT))) {
      result.errors.push(...compareRouteManifest(operations, readRouteReport(cwd)));
    }
    if (earlier !== null && earlier.trim() !== source.trim()) {
      runOasdiff(cwd, ["breaking", `${mergeBase}:${SPEC_PATH}`, SPEC_PATH, "--fail-on", "MISSING-VERSION-BUMP"], apiDiffBinary);
    }
    if (result.errors.length === 0) result.notes.push(`${operations.length} OpenAPI operation(s) checked for parity, freshness and compatibility.`);
  } catch (error) {
    result.errors.push(error.message);
  }
  return result;
}
