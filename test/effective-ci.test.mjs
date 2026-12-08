import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { checkCiPolicy, DEFAULT_CONFIG } from "../checks/index.mjs";
import { createRepo } from "./helpers.mjs";

const gate = "pnpm run lint";
const workflowFile = ".github/workflows/ci.yml";
const workflow = ({ job = "", step = "", before = "", events = "[push, pull_request]", run = gate } = {}) => `name: CI
on: ${events}
permissions: { contents: read }
jobs:
${before}  verify:
    runs-on: ubuntu-latest
${job}    steps:
      - run: ${run}
${step}`;

/**
 * Checks a temporary workflow with a required lint command.
 * @param {string} source workflow YAML
 * @param {string} [baseRef] configured comparison branch
 * @returns {string[]} policy errors
 */
function errorsFor(source, baseRef = DEFAULT_CONFIG.baseRef) {
  const { dir: cwd } = createRepo({ [workflowFile]: source });
  const config = structuredClone(DEFAULT_CONFIG);
  config.baseRef = baseRef;
  config.ci.requiredCommands = [gate];
  return checkCiPolicy({ cwd, config }).errors;
}

describe("effective required CI gates", () => {
  it("accepts standard events, explicit success conditions and blocking steps", () => {
    const source = workflow({ job: "    if: success()\n    continue-on-error: false\n", step: "        if: true\n        continue-on-error: false\n" });
    assert.deepEqual(errorsFor(source), []);
  });

  it("rejects a required job that only runs on push", () => {
    const source = workflow({ events: "pull_request", job: "    if: github.event_name == 'push'\n" });
    assert.match(errorsFor(source).join("\n"), /Required gate.*pnpm run lint/);
  });

  it("rejects a required step controlled by a feature flag", () => {
    const source = workflow({ events: "pull_request", step: "        if: ${{ vars.RUN_LINT == 'true' }}\n" });
    assert.match(errorsFor(source).join("\n"), /Required gate.*pnpm run lint/);
  });

  it("rejects conditional prerequisites of required jobs", () => {
    const before = "  setup:\n    runs-on: ubuntu-latest\n    if: false\n    steps:\n      - run: pnpm run prepare\n";
    const source = workflow({ events: "pull_request", job: "    needs: setup\n", before });
    assert.match(errorsFor(source).join("\n"), /Required gate.*pnpm run lint/);
  });

  it("rejects expression-valued continuation on error at job and step level", () => {
    const source = workflow({ events: "pull_request", job: "    continue-on-error: ${{ vars.ALLOW_FAILURE }}\n", step: "        continue-on-error: ${{ vars.ALLOW_FAILURE }}\n" });
    const errors = errorsFor(source);
    assert.ok(errors.some((error) => /verify:.*continue-on-error/.test(error)), errors.join("\n"));
    assert.ok(errors.some((error) => /step 1:.*continue-on-error/.test(error)), errors.join("\n"));
  });

  it("preserves PR base branch filters and rejects a PR workflow filtered by paths", () => {
    const events = "\n  push:\n    branches: [main]\n  pull_request:\n    branches: [main]";
    assert.deepEqual(errorsFor(workflow({ events })), []);
    assert.match(errorsFor(workflow({ events: `${events}\n    paths: ['src/**']` })).join("\n"), /Required gate.*pnpm run lint/);
  });

  it("requires PR branch filters to include the configured base branch", () => {
    const events = "\n  pull_request:\n    branches: ['release/**']";
    assert.match(errorsFor(workflow({ events })).join("\n"), /Required gate.*main/);
    assert.deepEqual(errorsFor(workflow({ events }), "origin/release/stable"), []);
  });

  it("rejects PR branch ignore filters and negations that exclude the base branch", () => {
    const ignore = "\n  pull_request:\n    branches-ignore: ['m*']";
    const negate = "\n  pull_request:\n    branches: ['**', '!main']";
    const reinclude = "\n  pull_request:\n    branches: ['**', '!main', main]";
    assert.match(errorsFor(workflow({ events: ignore })).join("\n"), /Required gate.*main/);
    assert.match(errorsFor(workflow({ events: negate })).join("\n"), /Required gate.*main/);
    assert.deepEqual(errorsFor(workflow({ events: reinclude })), []);
  });

  it("includes the root branch when a globstar filter matches zero directories", () => {
    const events = "\n  pull_request:\n    branches-ignore: ['**/main']";
    assert.match(errorsFor(workflow({ events })).join("\n"), /Required gate.*main/);
  });

  it("requires push-only workflows to cover branch pushes to the base branch", () => {
    for (const filters of ["tags: ['v*']", "tags-ignore: ['v*']", "branches: [develop]"]) {
      const events = `\n  push:\n    ${filters}`;
      assert.match(errorsFor(workflow({ events })).join("\n"), /Required gate.*main/);
    }
    const events = "\n  push:\n    branches: [main]\n    tags: ['v*']";
    assert.deepEqual(errorsFor(workflow({ events })), []);
  });

  it("cannot establish required coverage with unsupported branch patterns", () => {
    const events = "\n  pull_request:\n    branches: [main, '!m[a]in']";
    assert.match(errorsFor(workflow({ events })).join("\n"), /Required gate.*main/);
  });

  it("requires a dedicated run step for a mandatory command", () => {
    const examples = [
      `|\n          cat <<'HELP'\n          ${gate}\n          HELP`,
      `|\n          if test -f package.json; then\n            ${gate}\n          fi`,
      `|\n          pnpm run typecheck\n          ${gate}`,
    ];
    for (const run of examples) {
      assert.match(errorsFor(workflow({ run })).join("\n"), /Required gate.*dedicated/);
    }
  });

  it("allows whitespace and standalone comments around a dedicated command", () => {
    const run = `|\n          # Check source style\n\n          ${gate}  \n          # End of lint step`;
    assert.deepEqual(errorsFor(workflow({ run })), []);
  });

  it("requires the distributed production audit in the generated workflow", () => {
    const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
    const source = read("../templates/github/workflows/ci.yml");
    const config = JSON.parse(read("../templates/framework/config.json"));
    const pins = read("../templates/framework/action-pins.json");
    const { dir: cwd } = createRepo({ [workflowFile]: source, ".framework/action-pins.json": pins });
    const localConfig = { ...DEFAULT_CONFIG, ci: { ...DEFAULT_CONFIG.ci, ...config.ci } };
    assert.deepEqual(checkCiPolicy({ cwd, config: localConfig }).errors, []);
    assert.ok(config.ci.requiredCommands.includes("pnpm audit --prod --audit-level high"));
  });
});
