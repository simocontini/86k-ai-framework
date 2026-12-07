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
    const code = `/** Sums gross amounts in cents. */\nexport function sumGross(items: { cents: number }[]): number {\n  return items.reduce((total, item) => total + item.cents, 0);\n}\n`;
    assert.deepEqual(await ruleIds("apps/web/src/features/payroll/domain/payroll-totals.ts", code), []);
  });

  it("blocks cognitive complexity and nesting", async () => {
    const ids = await ruleIds("src/lib/classify.ts", deeplyNested);
    assert.ok(ids.includes("sonarjs/cognitive-complexity"), ids.join());
    assert.ok(ids.includes("max-depth"), ids.join());
  });

  it("requires JSDoc on exported functions outside tests", async () => {
    const code = "export const formatCents = (cents: number): string => (cents / 100).toFixed(2);\n";
    assert.deepEqual(await ruleIds("src/lib/format-cents.ts", code), ["86k/require-doc-comment"]);
    assert.deepEqual(await ruleIds("src/lib/format-cents.test.ts", code), []);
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
    const component = `import { useQuery } from "@tanstack/react-query";\nexport function EmployeeTable() { return useQuery; }\n`;
    assert.ok((await ruleIds("apps/web/src/features/hr/components/EmployeeTable.tsx", component)).includes("@typescript-eslint/no-restricted-imports"));
    const route = `import { findEmployee } from "../repositories/employee-repository";\n/** Doc. */\nexport function handler() { return findEmployee; }\n`;
    assert.ok((await ruleIds("apps/api/src/routes/employees.ts", route)).includes("@typescript-eslint/no-restricted-imports"));
  });

  it("forbids HTTP frameworks in services", async () => {
    const code = `import type { Request } from "express";\n/** Doc. */\nexport function createEmployee(req: Request) { return req; }\n`;
    assert.ok((await ruleIds("apps/api/src/services/employee-service.ts", code)).includes("@typescript-eslint/no-restricted-imports"));
  });

  it("allows type-only imports across layers and the == null idiom", async () => {
    const component = `import type { Employee } from "@workspace/api-client";
import type { QueryKey } from "@tanstack/react-query";
export function EmployeeRow(props: { employee: Employee; queryKey: QueryKey }) { return props.employee.id == null ? null : props.queryKey; }
`;
    assert.deepEqual(await ruleIds("apps/web/src/features/hr/components/EmployeeRow.tsx", component), []);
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
    for (const name of ["user-service.ts", "user.service.test.ts", "EmployeeTable.tsx", "vite.config.ts", "index.tsx", "useEmployeesPage.ts", "AppShell.test.ts"]) {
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
