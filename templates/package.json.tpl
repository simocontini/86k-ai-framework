{
  "name": "{{PROJECT_NAME}}",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@10.26.1",
  "engines": { "node": ">=22.18" },
  "scripts": {
    "lint": "eslint .",
    "typecheck": "tsc -p tsconfig.json --noEmit",
    "codegen": "86k codegen",
    "check": "86k-check all"
  },
  "devDependencies": {
    "@86k/ai-framework": "git+ssh://git@github.com/simocontini/86k-ai-framework.git#v{{FRAMEWORK_VERSION}}",
    "eslint": "^9.39.5",
    "typescript": "~5.9.3"
  }
}
