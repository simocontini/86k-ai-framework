import assert from "node:assert/strict";
import fs from "node:fs";
import { describe, it } from "node:test";
import { checkDependencies, DEFAULT_CONFIG, writeBaselineApprovals } from "../checks/index.mjs";
import { createRepo } from "./helpers.mjs";

const manifest = (sections) => JSON.stringify({ name: "consumer", ...sections });
const approvals = (dependencies) => JSON.stringify({ dependencies });
const approval = { name: "sample", reason: "Compatibility with the API client", approvedBy: "@lead", date: "2026-12-07" };
const approvalPath = ".framework/approved-dependencies.json";
const contextFor = (repo) => ({ cwd: repo.dir, base: repo.base, config: DEFAULT_CONFIG });

describe("dependency approval scope", () => {
  it("requires the exact new spec for a changed dependency", () => {
    const repo = createRepo({ "package.json": manifest({ dependencies: { sample: "^1.0.0" } }) });
    repo.write({ "package.json": manifest({ dependencies: { sample: "^2.0.0" } }), [approvalPath]: approvals([approval]) });
    repo.commit("Change the package spec");
    const context = contextFor(repo);
    assert.match(checkDependencies(context).errors.join("\n"), /sample.*\^2\.0\.0.*not approved/);

    const exact = { ...approval, section: "dependencies", spec: "^2.0.0" };
    repo.write({ [approvalPath]: approvals([approval, exact, { ...exact, spec: "^1.0.0" }]) });
    assert.deepEqual(checkDependencies(context).errors, []);
  });

  it("requires separate approval when a development dependency becomes a production dependency", () => {
    const repo = createRepo({ "packages/a/package.json": manifest({ devDependencies: { sample: "^1.0.0" } }) });
    repo.write({
      "packages/a/package.json": manifest({ dependencies: { sample: "^1.0.0" } }),
      [approvalPath]: approvals([{ ...approval, section: "devDependencies", spec: "^1.0.0" }]),
    });
    repo.commit("Move dependency to production");
    assert.match(checkDependencies(contextFor(repo)).errors.join("\n"), /packages\/a\/package\.json.*dependencies/);
    repo.write({ [approvalPath]: approvals([{ ...approval, section: "dependencies", spec: "^1.0.0" }]) });
    assert.deepEqual(checkDependencies(contextFor(repo)).errors, []);
  });

  it("validates exact approval metadata, including real calendar dates", () => {
    const repo = createRepo({
      [approvalPath]: approvals([
        { ...approval, section: "dependencies" },
        { ...approval, section: "dependencies", spec: "^2.0.0", date: "2026-02-31" },
      ]),
    });
    const errors = checkDependencies(contextFor(repo)).errors.join("\n");
    assert.match(errors, /section and spec/);
    assert.match(errors, /date.*YYYY-MM-DD/);
  });

  it("accepts workspace, approved Git and explicitly private references during registry verification", () => {
    const repo = createRepo();
    repo.write({
      "package.json": manifest({ dependencies: { workspace: "workspace:*", sample: "github:example/library#v1", private: "^1.2.0" } }),
      [approvalPath]: approvals([
        { ...approval, name: "workspace" },
        { ...approval, section: "dependencies", spec: "github:example/library#v1" },
        { ...approval, name: "private", section: "dependencies", spec: "^1.2.0", registry: false },
      ]),
    });
    repo.commit("Add dependencies from reviewed sources");
    assert.deepEqual(checkDependencies({ ...contextFor(repo), verifyRegistry: true }).errors, []);
  });

  it("baselines existing non-registry references by exact section and spec", () => {
    const repo = createRepo();
    repo.write({ "package.json": manifest({ devDependencies: { sample: "file:../sample.tgz" } }) });
    repo.commit("Install an existing local package");
    const context = contextFor(repo);
    const { dependencies } = JSON.parse(fs.readFileSync(writeBaselineApprovals(repo.dir, DEFAULT_CONFIG), "utf8"));
    assert.equal(dependencies[0].section, "devDependencies");
    assert.equal(dependencies[0].spec, "file:../sample.tgz");
    assert.deepEqual(checkDependencies({ ...context, verifyRegistry: true }).errors, []);
  });
});
