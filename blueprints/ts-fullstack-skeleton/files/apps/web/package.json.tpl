{
  "name": "@{{PROJECT_SCOPE}}/web",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"src/**/*.test.ts\"",
    "test:e2e": "node -e \"console.error('E2E tests are not configured. Add browser tests for critical flows and replace this script (TST-6).'); process.exitCode = 1\""
  },
  "dependencies": {
    "@{{PROJECT_SCOPE}}/api-spec": "workspace:*",
    "@{{PROJECT_SCOPE}}/notes-domain": "workspace:*",
    "@tanstack/react-query": "^5.0.0",
    "react": "^19.0.0"
  }
}
