{
  "name": "@{{PROJECT_NAME}}/api",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test \"src/**/*.test.ts\""
  },
  "dependencies": {
    "@{{PROJECT_NAME}}/notes-domain": "workspace:*"
  }
}
