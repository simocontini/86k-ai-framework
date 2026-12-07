/**
 * Check `ci-policy` (standard SEC-5): GitHub workflows follow least privilege,
 * use only reviewed actions pinned to full commit SHAs and keep the blocking gates.
 */
import fs from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";
import { readJson } from "./lib/config.mjs";
import { createResult } from "./result.mjs";

const PINNED_ACTION = /^([\w.-]+\/[\w.-]+)(?:\/[\w./-]+)?@([a-f0-9]{40})$/;

/**
 * Parses workflow YAML rejecting duplicate keys and aliases.
 * @param {string} source YAML text
 * @returns {any}
 */
export function parseWorkflow(source) {
  const doc = parseDocument(source, { uniqueKeys: true, merge: false });
  if (doc.errors.length > 0) throw new Error(`invalid YAML: ${doc.errors.map((error) => error.message).join("; ")}`);
  return doc.toJS({ maxAliasCount: 0 });
}

/**
 * Validates a `permissions` block: only `contents: read` is accepted.
 * @param {unknown} permissions block value
 * @param {string} where location label
 * @param {string[]} errors collector
 */
function checkPermissions(permissions, where, errors) {
  const isMap = permissions && typeof permissions === "object" && !Array.isArray(permissions);
  const entries = isMap ? Object.entries(permissions) : [];
  const isReadOnly = isMap && entries.every(([scope, mode]) => scope === "contents" && mode === "read");
  if (!isReadOnly) errors.push(`${where}: permissions must be exactly { contents: read }; request any extra scope through an ADR.`);
}

/**
 * Validates one `uses:` step against the approved pins.
 * @param {{ uses: string, with?: Record<string, unknown> }} step workflow step
 * @param {Record<string, { sha: string, version: string }>} pins approved pins
 * @param {string} where location label
 * @param {string[]} errors collector
 */
function checkAction(step, pins, where, errors) {
  const match = PINNED_ACTION.exec(step.uses);
  if (!match) return void errors.push(`${where}: '${step.uses}' must be a remote action pinned to a 40-char commit SHA.`);
  const [, repo, sha] = match;
  if (pins[repo]?.sha !== sha) return void errors.push(`${where}: '${step.uses}' is not in the approved pins file.`);
  if (repo !== "actions/checkout") return;
  const inputs = step.with ?? {};
  if (inputs["persist-credentials"] !== false) errors.push(`${where}: actions/checkout needs 'persist-credentials: false'.`);
  if (inputs["fetch-depth"] !== 0) errors.push(`${where}: actions/checkout needs 'fetch-depth: 0' (checks compare with the base ref).`);
}

/**
 * Validates the jobs of a workflow.
 * @param {Record<string, any>} jobs workflow jobs
 * @param {Record<string, { sha: string }>} pins approved pins
 * @param {string} file workflow file label
 * @param {string[]} errors collector
 */
function checkJobs(jobs, pins, file, errors) {
  for (const [jobName, job] of Object.entries(jobs)) {
    const where = `${file} › ${jobName}`;
    if (job.uses !== undefined) errors.push(`${where}: reusable workflows must be reviewed and vendored, not called.`);
    if (job.secrets !== undefined) errors.push(`${where}: do not forward secrets to jobs.`);
    if (job.permissions !== undefined) checkPermissions(job.permissions, where, errors);
    for (const [index, step] of (job.steps ?? []).entries()) {
      if (step.uses !== undefined) checkAction(step, pins, `${where} step ${index + 1}`, errors);
      if (step["continue-on-error"] === true) errors.push(`${where} step ${index + 1}: gates must block, remove continue-on-error.`);
    }
  }
}

/**
 * Validates one parsed workflow.
 * @param {any} workflow parsed workflow
 * @param {{ pins: Record<string, { sha: string }>, allowedEvents: string[] }} policy
 * @param {string} file workflow file label
 * @returns {string[]} errors
 */
export function checkWorkflow(workflow, policy, file) {
  const errors = [];
  checkPermissions(workflow?.permissions, `${file} (top level)`, errors);
  const events = typeof workflow?.on === "object" && workflow.on !== null ? Object.keys(workflow.on) : [String(workflow?.on)];
  const forbidden = events.filter((event) => !policy.allowedEvents.includes(event));
  if (forbidden.length > 0) errors.push(`${file}: events not allowed by policy: ${forbidden.join(", ")} (e.g. pull_request_target).`);
  checkJobs(workflow?.jobs ?? {}, policy.pins, file, errors);
  return errors;
}

/**
 * Lists run commands of all workflows, one trimmed line each.
 * @param {any[]} workflows parsed workflows
 * @returns {Set<string>}
 */
export function runCommands(workflows) {
  const steps = workflows.flatMap((workflow) => Object.values(workflow?.jobs ?? {}).flatMap((job) => job.steps ?? []));
  return new Set(steps.flatMap((step) => String(step.run ?? "").split("\n").map((line) => line.trim())).filter(Boolean));
}

/**
 * Runs the ci-policy check.
 * @param {{ cwd: string, config: typeof import("./lib/config.mjs").DEFAULT_CONFIG }} context
 * @returns {import("./result.mjs").CheckResult}
 */
export function checkCiPolicy({ cwd, config }) {
  const result = createResult("ci-policy");
  const dir = path.join(cwd, config.ci.workflowsDir);
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((file) => /\.ya?ml$/.test(file)).sort() : [];
  if (files.length === 0) return { ...result, errors: [`No workflows found in ${config.ci.workflowsDir}: CI gates are mandatory.`] };
  const policy = { pins: readJson(path.join(cwd, config.ci.pinsFile), {}), allowedEvents: config.ci.allowedEvents };
  const workflows = [];
  for (const file of files) {
    try {
      const workflow = parseWorkflow(fs.readFileSync(path.join(dir, file), "utf8"));
      workflows.push(workflow);
      result.errors.push(...checkWorkflow(workflow, policy, file));
    } catch (error) {
      result.errors.push(`${file}: ${error.message}`);
    }
  }
  const commands = runCommands(workflows);
  for (const command of config.ci.requiredCommands) {
    if (!commands.has(command)) result.errors.push(`Required gate command missing from workflows: '${command}'.`);
  }
  result.notes.push(`${files.length} workflow(s), ${config.ci.requiredCommands.length} required command(s) checked.`);
  return result;
}
