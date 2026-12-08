{
  "name": "@86k-example/notes",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.26.1",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "eslint .",
    "test": "node scripts/run-tests.mjs",
    "test:e2e": "pnpm --filter ./apps/web run test:e2e",
    "codegen": "86k codegen",
    "test:routes": "node scripts/report-routes.mjs",
    "db:migrate": "pnpm --filter ./packages/db run migrate",
    "check": "86k-check all"
  },
  "devDependencies": {
    "@86k/ai-framework": "file:./framework.tgz",
    "@types/node": "^22.20.7",
    "@types/react": "^19.3.3",
    "eslint": "^9.39.5",
    "@vitest/coverage-v8": "5.1.2",
    "happy-dom": "21.0.4",
    "vitest": "5.1.2",
    "typescript": "~5.9.3"
  }
}
