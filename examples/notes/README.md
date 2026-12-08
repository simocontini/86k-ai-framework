# Notes reference example

This reference workspace illustrates tenant-scoped CRUD and a frontend list.
Use it to study the full-stack profile's layer boundaries. `keel init` creates the project layout separately.

To run the example, copy this directory to a scratch workspace. Pack the framework with `pnpm pack` from the framework root and place the tarball in the scratch workspace as `framework.tgz`. Rename each `package.json.tpl` to `package.json` in the copy.

With Node.js 22.18 or newer and pnpm 10.26.1, run the workspace checks.

```sh
pnpm install
pnpm run codegen --check
pnpm run typecheck
pnpm run lint
pnpm test
pnpm run test:routes
```

The test suite includes React rendering and combines coverage from the Node test runner and Vitest into `coverage/lcov.info`. `test-mappings.json` lists the shared suites used for the changed-file gate when framework CI applies this fixture.

For a local PostgreSQL database, set `DATABASE_URL` and run `pnpm run db:migrate`. The `devcontainer` blueprint provides a local database.

[Notes reference feature](docs/features/notes.md) · [Funzionalità di riferimento Note](docs/features/notes.it.md)
