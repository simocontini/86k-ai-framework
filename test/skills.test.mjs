import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = path.resolve(import.meta.dirname, "..");
const SKILLS_DIR = path.join(ROOT, "skills");
const SKILL_NAMES = fs.readdirSync(SKILLS_DIR).filter((name) => fs.existsSync(path.join(SKILLS_DIR, name, "SKILL.md")));
/** A backticked kebab-case name directly before or after the word "skill". */
const SKILL_REFERENCE = /`([a-z][a-z0-9]*(?:-[a-z0-9]+)*)` skill|skill `([a-z][a-z0-9]*(?:-[a-z0-9]+)*)`/g;

/** Reads one skill's frontmatter fields. */
function readFrontmatter(name) {
  const text = fs.readFileSync(path.join(SKILLS_DIR, name, "SKILL.md"), "utf8");
  const block = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1] ?? "";
  return Object.fromEntries(block.split("\n").map((line) => {
    const index = line.indexOf(":");
    return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
  }));
}

/** Lists the skill names a document refers to with the word "skill". */
function referencedSkills(file) {
  const text = fs.readFileSync(file, "utf8");
  return [...text.matchAll(SKILL_REFERENCE)].map((match) => match[1] ?? match[2]);
}

describe("skills", () => {
  it("declare a name equal to their folder and a description agents can match", () => {
    for (const name of SKILL_NAMES) {
      const fields = readFrontmatter(name);
      assert.equal(fields.name, name);
      assert.ok(fields.description?.length >= 40 && fields.description.length <= 1024, `${name}: description length`);
      assert.match(fields.description, /\bUse (?:when|whenever|for|before|on|in)\b/, `${name}: description says when to use it`);
    }
  });

  it("only refer to skills that Keel ships", () => {
    const documents = [
      ...SKILL_NAMES.map((name) => path.join(SKILLS_DIR, name, "SKILL.md")),
      path.join(ROOT, "AGENTS.md"),
      path.join(ROOT, "templates/AGENTS.md"),
      path.join(ROOT, "docs/methodology/workflow.en.md"),
      path.join(ROOT, "docs/methodology/workflow.it.md"),
      path.join(ROOT, "standards/core/05-testing.md"),
    ];
    for (const file of documents) {
      for (const name of referencedSkills(file)) assert.ok(SKILL_NAMES.includes(name), `${path.relative(ROOT, file)} names unknown skill ${name}`);
    }
  });

  it("start test-first work from the feature spec and close bug fixes with a regression test", () => {
    const tdd = fs.readFileSync(path.join(SKILLS_DIR, "tdd/SKILL.md"), "utf8");
    const debug = fs.readFileSync(path.join(SKILLS_DIR, "debug-systematically/SKILL.md"), "utf8");
    assert.match(tdd, /docs\/features\/<feature>\.md/);
    assert.match(tdd, /only specification/);
    assert.match(debug, /`tdd` skill/);
    assert.match(debug, /regression test/i);
  });

  it("are wired into the procedures that write code or fix failures", () => {
    const callers = { "new-feature": ["tdd", "debug-systematically"], "new-endpoint": ["tdd", "debug-systematically"],
      "new-migration": ["tdd"], "refactor-complexity": ["debug-systematically"], "bootstrap-mvp": ["tdd", "debug-systematically"] };
    for (const [caller, expected] of Object.entries(callers)) {
      const text = fs.readFileSync(path.join(SKILLS_DIR, caller, "SKILL.md"), "utf8");
      for (const name of expected) assert.ok(text.includes(`\`${name}\``), `${caller} calls ${name}`);
    }
    for (const file of ["AGENTS.md", "templates/AGENTS.md"]) {
      const text = fs.readFileSync(path.join(ROOT, file), "utf8");
      assert.match(text, /`tdd` skill/, file);
      assert.match(text, /`debug-systematically` skill/, file);
    }
  });

  it("credit the upstream licence of adapted skills", () => {
    for (const name of ["tdd", "debug-systematically"]) {
      const notice = fs.readFileSync(path.join(SKILLS_DIR, name, "NOTICE.md"), "utf8");
      assert.match(notice, /MIT License/);
      assert.match(notice, /Copyright \(c\) 2025 Jesse Vincent/);
    }
  });
});
