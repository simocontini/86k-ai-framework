#!/usr/bin/env bash
set -euo pipefail

framework_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../.." && pwd -P)"
temp_root="$(cd -- "${RUNNER_TEMP:-${TMPDIR:-/tmp}}" && pwd -P)"
scratch="$(mktemp -d "$temp_root/86k-consumer.XXXXXXXX")"
[[ "$(cd -- "$scratch" && pwd -P)" == "$scratch" ]]
trap 'cd -- "$temp_root" && rm -rf -- "$scratch"' EXIT

pnpm --dir "$framework_root" pack --out "$scratch/framework.tgz"

mkdir -- "$scratch/consumer"
cd -- "$scratch/consumer"
git init --initial-branch=main
git config user.name "86k CI"
git config user.email "ci@86k.invalid"
git commit --allow-empty -m "Create consumer baseline"
base="$(git rev-parse HEAD)"
printf 'node_modules/\n' > .gitignore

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
pnpm exec 86k init
[[ "$(cd -- node_modules && pwd -P)" == "$scratch/consumer/node_modules" ]]
mv -- "$scratch/consumer/node_modules" "$scratch/bootstrap-node-modules"
pnpm install --lockfile-only --no-frozen-lockfile
pnpm install --frozen-lockfile

# The generated flat config uses TypeScript's project service, including when linting itself.
cat > tsconfig.json <<'JSON'
{
  "compilerOptions": { "allowJs": true, "module": "NodeNext", "noEmit": true, "strict": true },
  "include": ["eslint.config.mjs", "apps/smoke/src/**/*.ts"]
}
JSON
mkdir -p apps/smoke/src
cat > apps/smoke/src/message.ts <<'TS'
/** Example value for the consumer lint check. */
export const smokeMessage = "Framework installed";
TS

git add -- package.json
pnpm exec 86k-check dependencies --init
git add -- .
git commit -m "Install framework in the consumer"
pnpm run lint
pnpm exec 86k-check all --base "$base"
