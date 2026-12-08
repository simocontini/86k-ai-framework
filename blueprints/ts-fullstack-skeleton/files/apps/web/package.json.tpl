{
  "name": "@{{PROJECT_NAME}}/web",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"src/**/*.test.ts\"",
    "test:e2e": "echo \"Add Playwright e2e tests for the critical flows (TST-6)\""
  },
  "dependencies": {
    "@{{PROJECT_NAME}}/notes-domain": "workspace:*",
    "@tanstack/react-query": "^5.0.0",
    "react": "^19.0.0"
  }
}
