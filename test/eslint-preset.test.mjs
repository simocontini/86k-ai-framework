import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { ESLint } from "eslint";
import { createConfig } from "../eslint/index.mjs";
import { findInvalidSegment } from "../eslint/rules/filename-case.mjs";

const ROOT = path.resolve(import.meta.dirname, "fixtures-virtual");
const eslint = new ESLint({ cwd: ROOT, overrideConfigFile: true, overrideConfig: createConfig() });

/**
 * Lints a snippet as if it lived at `relativePath` and returns the rule ids reported.
 * @param {string} relativePath virtual path inside the project
 * @param {string} code source text
 * @returns {Promise<string[]>}
 */
async function ruleIds(relativePath, code) {
  const [result] = await eslint.lintText(code, { filePath: path.join(ROOT, relativePath) });
  return result.messages.map((message) => message.ruleId ?? message.message);
}

const deeplyNested = `
/** Classifies a value. */
export function classify(a: number, b: number) {
  if (a > 0) { if (b > 0) { if (a > b) { if (a > 10) { return 1; } } } }
  for (const x of [a, b]) { if (x) { while (x > 0) { if (x % 2) { return 2; } else if (x % 3) { return 3; } else { return 4; } } } }
  return a && b || a ? (b ? 5 : 6) : 7;
}`;

describe("eslint preset", () => {
  it("accepts a clean domain module", async () => {
    const code = `/** Sums durations in milliseconds. */\nexport function sumDurations(items: { durationMs: number }[]): number {\n  return items.reduce((total, item) => total + item.durationMs, 0);\n}\n`;
    assert.deepEqual(await ruleIds("apps/web/src/features/notes/domain/note-stats.ts", code), []);
  });

  it("blocks cognitive complexity and nesting", async () => {
    const ids = await ruleIds("src/lib/classify.ts", deeplyNested);
    assert.ok(ids.includes("sonarjs/cognitive-complexity"), ids.join());
    assert.ok(ids.includes("max-depth"), ids.join());
  });

  it("requires JSDoc on exported functions outside tests", async () => {
    const code = "export const formatSeconds = (durationMs: number): string => (durationMs / 1000).toFixed(2);\n";
    assert.deepEqual(await ruleIds("src/lib/format-seconds.ts", code), ["86k/require-doc-comment"]);
    assert.deepEqual(await ruleIds("src/lib/format-seconds.test.ts", code), []);
  });

  it("enforces file and identifier naming", async () => {
    const code = "/** Doc. */\nexport function Do_thing(): void {}\n";
    const ids = await ruleIds("src/lib/myHelper.ts", code);
    assert.ok(ids.includes("86k/filename-case"), ids.join());
    assert.ok(ids.includes("@typescript-eslint/naming-convention"), ids.join());
  });

  it("forbids React, ORM and browser globals in domain code", async () => {
    const code = `import { useState } from "react";\nimport { eq } from "drizzle-orm";\n/** Doc. */\nexport function readToken(): string | null {\n  return localStorage.getItem("t") ?? String(useState ?? eq);\n}\n`;
    const ids = await ruleIds("apps/web/src/features/auth/domain/token.ts", code);
    assert.equal(ids.filter((id) => id === "@typescript-eslint/no-restricted-imports").length, 2, ids.join());
    assert.ok(ids.includes("no-restricted-globals"), ids.join());
  });

  it("forbids data fetching in components and repositories in routes", async () => {
    const component = `import { useQuery } from "@tanstack/react-query";\nexport function NoteList() { return useQuery; }\n`;
    assert.ok((await ruleIds("apps/web/src/features/notes/components/NoteList.tsx", component)).includes("@typescript-eslint/no-restricted-imports"));
    const route = `import { findNote } from "../repositories/note-repository";\n/** Doc. */\nexport function handler() { return findNote; }\n`;
    assert.ok((await ruleIds("apps/api/src/routes/notes.ts", route)).includes("@typescript-eslint/no-restricted-imports"));
  });

  it("keeps the transport in shared/api out of feature components and domain modules", async () => {
    const component = 'import { getJson } from "../../../shared/api/client.ts";\nexport function NoteList() { return getJson; }\n';
    const domain = 'import { getJson } from "../../../shared/api/client.ts";\n/** Doc. */\nexport function listNotes() { return getJson; }\n';
    assert.ok((await ruleIds("apps/web/src/features/notes/components/NoteList.tsx", component)).includes("@typescript-eslint/no-restricted-imports"));
    assert.ok((await ruleIds("apps/web/src/features/notes/domain/list-notes.ts", domain)).includes("@typescript-eslint/no-restricted-imports"));
  });

  it("forbids HTTP frameworks in services", async () => {
    const code = `import type { Request } from "express";\n/** Doc. */\nexport function createNote(req: Request) { return req; }\n`;
    assert.ok((await ruleIds("apps/api/src/services/note-service.ts", code)).includes("@typescript-eslint/no-restricted-imports"));
  });

  it("allows type-only imports across layers and the == null idiom", async () => {
    const component = `import type { Note } from "@workspace/api-client";
import type { QueryKey } from "@tanstack/react-query";
export function NoteRow(props: { note: Note; queryKey: QueryKey }) { return props.note.id == null ? null : props.queryKey; }
`;
    assert.deepEqual(await ruleIds("apps/web/src/features/notes/components/NoteRow.tsx", component), []);
  });

  it("forbids any and eval", async () => {
    const code = `/** Doc. */\nexport function run(input: any) { return eval(input); }\n`;
    const ids = await ruleIds("src/lib/run.ts", code);
    assert.ok(ids.includes("@typescript-eslint/no-explicit-any"));
    assert.ok(ids.includes("no-eval"));
  });
});

describe("filename-case", () => {
  it("accepts kebab-case, dotted suffixes and PascalCase components", () => {
    for (const name of ["user-service.ts", "user.service.test.ts", "NoteList.tsx", "vite.config.ts", "index.tsx", "useNotesPage.ts", "AppShell.test.ts"]) {
      assert.equal(findInvalidSegment(name), null, name);
    }
  });

  it("rejects camelCase, snake_case and PascalCase outside components", () => {
    assert.equal(findInvalidSegment("userService.ts"), "userService");
    assert.equal(findInvalidSegment("user_service.ts"), "user_service");
    assert.equal(findInvalidSegment("UserService.ts"), "UserService");
    assert.equal(findInvalidSegment("userHelpers.ts"), "userHelpers");
  });
});
