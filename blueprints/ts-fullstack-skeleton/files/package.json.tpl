{
  "name": "{{PROJECT_NAME}}",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.26.1",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "lint": "eslint .",
    "test": "node --test \"apps/**/*.test.ts\" \"packages/**/*.test.ts\"",
    "test:e2e": "pnpm --filter ./apps/web run test:e2e",
    "codegen": "pnpm --filter ./packages/api-spec run codegen",
    "db:migrate": "pnpm --filter ./packages/db run migrate",
    "check": "86k-check all"
  },
  "devDependencies": {
    "@86k/ai-framework": "git+ssh://git@github.com/simocontini/86k-ai-framework.git#v{{FRAMEWORK_VERSION}}",
    "@types/node": "^22.20.7",
    "@types/react": "^19.3.3",
    "eslint": "^9.39.5",
    "typescript": "~5.9.3"
  }
}
