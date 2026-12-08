{
  "name": "@keel-example/web",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"src/**/*.test.ts\"",
    "test:e2e": "node -e \"console.error('E2E tests are not configured. Add browser tests for critical flows and replace this script (TST-5).'); process.exitCode = 1\""
  },
  "devDependencies": {
    "@types/react-dom": "19.3.0",
    "react-dom": "19.3.1"
  },
  "dependencies": {
    "@keel-example/contracts": "workspace:*",
    "@keel-example/domain-shared": "workspace:*",
    "@tanstack/react-query": "^5.0.0",
    "react": "^19.0.0"
  }
}
