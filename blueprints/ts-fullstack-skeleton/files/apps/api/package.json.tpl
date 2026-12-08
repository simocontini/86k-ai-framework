{
  "name": "@{{PROJECT_SCOPE}}/api",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"src/**/*.test.ts\""
  },
  "dependencies": {
    "@{{PROJECT_SCOPE}}/api-spec": "workspace:*",
    "@{{PROJECT_SCOPE}}/notes-domain": "workspace:*"
  }
}
