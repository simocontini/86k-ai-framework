#!/usr/bin/env bash
set -euo pipefail

framework_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
temp_root="$(cd -- "${RUNNER_TEMP:-${TMPDIR:-/tmp}}" && pwd -P)"
scratch="$(mktemp -d "$temp_root/86k-consumer.XXXXXXXX")"
[[ "$(cd -- "$scratch" && pwd -P)" == "$scratch" ]]
trap 'cd -- "$temp_root" && rm -rf -- "$scratch"' EXIT

pnpm --dir "$framework_root" pack --out "$scratch/framework.tgz"
tar -tf "$scratch/framework.tgz" > "$scratch/packed-files.txt"
if grep -E '^package/examples/|^package/blueprints/ts-fullstack-skeleton/files/' "$scratch/packed-files.txt"; then
  printf '%s\n' "The package contains the Notes fixture." >&2
  exit 1
fi

mkdir -- "$scratch/consumer"
cd -- "$scratch/consumer"
git init --initial-branch=main
git config user.name "86k CI"
git config user.email "ci@86k.invalid"
git commit --allow-empty -m "Create consumer baseline"
base="$(git rev-parse HEAD)"
printf 'node_modules/\ncoverage/\n.framework/routes.json\n' > .gitignore

node --input-type=module - "$framework_root/package.json" <<'NODE'
import fs from "node:fs";

const { name, packageManager, devDependencies } = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const manifest = {
  name: "86k-smoke-consumer",
  private: true,
  type: "module",
  packageManager,
  scripts: { lint: "eslint ." },
  devDependencies: {
    [name]: "file:../framework.tgz",
    eslint: devDependencies.eslint,
    typescript: devDependencies.typescript,
  },
};
fs.writeFileSync("package.json", `${JSON.stringify(manifest, null, 2)}\n`);
NODE

# Make the packaged CLI available for init before creating the consumer lockfile.
pnpm install --no-lockfile --no-frozen-lockfile
pnpm exec 86k init --blueprints ci-contract-db
pnpm exec 86k status
test ! -e apps/api/src/routes/notes.ts
test ! -e packages/api-spec/openapi.yaml
node "$framework_root/.github/scripts/apply-notes-fixture.mjs" "$framework_root/examples/notes" "$scratch/consumer"
[[ "$(cd -- node_modules && pwd -P)" == "$scratch/consumer/node_modules" ]]
mv -- "$scratch/consumer/node_modules" "$scratch/bootstrap-node-modules"
pnpm install --lockfile-only --no-frozen-lockfile
pnpm install --frozen-lockfile

git add -- .
pnpm exec 86k-check dependencies --init
git add -- .framework/approved-dependencies.json
git commit -m "Install framework in the consumer"
pnpm run typecheck
pnpm run lint
pnpm run test
pnpm run test:routes
pnpm exec 86k codegen --check
if [[ "${1:-}" == "--verify-database" ]]; then
  : "${DATABASE_URL:?The database smoke test requires DATABASE_URL}"
  pnpm run db:migrate
  pnpm run db:migrate --expect-no-pending
  migration="$scratch/consumer/packages/db/migrations/0001_create_notes.sql"
  mv -- "$migration" "$scratch/applied-notes-migration.sql"
  if pnpm run db:migrate --expect-no-pending > "$scratch/removed-migration.log" 2>&1; then
    printf '%s\n' "The migration check accepted a missing applied file." >&2
    exit 1
  fi
  grep -F 'Applied migration is missing: 0001_create_notes.sql.' "$scratch/removed-migration.log"
  mv -- "$scratch/applied-notes-migration.sql" "$migration"
fi
pnpm exec 86k-check all --base "$base"
