/**
 * Applies SQL migrations in name order and records checksums (DB-1, DB-4).
 * The reference runner uses the PostgreSQL client installed by the dev and CI blueprints.
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.join(import.meta.dirname, "..", "migrations");
const PREPARE_LEDGER = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  name text PRIMARY KEY, checksum text NOT NULL, applied_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE schema_migrations ADD COLUMN IF NOT EXISTS checksum text;
`;

interface Migration {
  name: string;
  checksum: string;
  sql: string;
}

/**
 * Hashes the migration text with consistent line endings across checkouts.
 * @param sql full migration contents
 * @returns SHA-256 digest in hexadecimal
 */
export function checksumMigration(sql: string): string {
  return createHash("sha256").update(sql.replaceAll("\r\n", "\n")).digest("hex");
}

/**
 * Validates the migration ledger and selects the migrations that have not run.
 * @param migrations ordered SQL migrations
 * @param applied checksums recorded for completed migrations
 * @returns unapplied migrations in input order
 */
export function findPendingMigrations(migrations: readonly Migration[], applied: ReadonlyMap<string, string>): Migration[] {
  const checksums = new Map(migrations.map(({ name, checksum }) => [name, checksum]));
  for (const [name, checksum] of applied) {
    if (!checksum) throw new Error(`The ledger has no checksum for ${name}. Verify its applied contents before baselining it.`);
    const expected = checksums.get(name);
    if (expected === undefined) throw new Error(`Applied migration is missing: ${name}.`);
    if (checksum !== expected) throw new Error(`Checksum mismatch for ${name}. Restore the applied migration and add a new file for changes.`);
  }
  return migrations.filter(({ name }) => !applied.has(name));
}

/** Reads the versioned SQL files in the order they will be applied. */
function readMigrations(): Migration[] {
  if (!existsSync(MIGRATIONS_DIR)) return [];
  return readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith(".sql")).sort().map((name) => {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, name), "utf8");
    return { name, sql, checksum: checksumMigration(sql) };
  });
}

/**
 * Runs SQL through psql and keeps raw command errors out of the logs.
 * @param databaseUrl connection string
 * @param sql statements to run
 * @param variables values quoted by psql in statements that reference them
 * @returns psql output (tuples only)
 */
function runSql(databaseUrl: string, sql: string, variables: Readonly<Record<string, string>> = {}): string {
  const settings = Object.entries(variables).flatMap(([name, value]) => ["--set", `${name}=${value}`]);
  const args = ["-XqAt", "--set", "ON_ERROR_STOP=1", "--dbname", databaseUrl, ...settings, "--file", "-"];
  const result = spawnSync("psql", args, { input: sql, encoding: "utf8" });
  if (result.error && "code" in result.error && result.error.code === "ENOENT") {
    throw new Error("PostgreSQL client psql is required. Install postgresql-client or use the devcontainer blueprint.");
  }
  if (result.error || result.status !== 0) throw new Error("PostgreSQL command failed. Check the connection, permissions and migration SQL.");
  return result.stdout;
}

/** Loads the ledger, including older entries that predate checksums. */
function readAppliedMigrations(databaseUrl: string): Map<string, string> {
  const sql = PREPARE_LEDGER + "SELECT COALESCE(json_object_agg(name, checksum), '{}'::json) FROM schema_migrations;";
  const rows: Record<string, string | null> = JSON.parse(runSql(databaseUrl, sql));
  return new Map(Object.entries(rows).map(([name, checksum]) => [name, checksum ?? ""]));
}

/** Applies one migration and records its checksum within the same transaction. */
function applyMigration(databaseUrl: string, migration: Migration): void {
  const insert = "INSERT INTO schema_migrations (name, checksum) VALUES (:'migration_name', :'migration_checksum');";
  runSql(databaseUrl, `BEGIN;\n${migration.sql}\n${insert}\nCOMMIT;\n`, {
    migration_name: migration.name,
    migration_checksum: migration.checksum,
  });
}

/**
 * Applies pending migrations, or verifies a no-op run without applying any.
 * @param databaseUrl connection string
 * @param isCheckOnly require zero pending SQL files
 * @returns names of the applied migrations
 */
export function applyPendingMigrations(databaseUrl: string, isCheckOnly = false): string[] {
  const migrations = readMigrations();
  if (migrations.length === 0 && !isCheckOnly) return [];
  const pending = findPendingMigrations(migrations, readAppliedMigrations(databaseUrl));
  const names = pending.map(({ name }) => name);
  if (isCheckOnly && pending.length > 0) {
    throw new Error(`Expected zero pending migrations. Pending: ${names.join(", ")}.`);
  }
  for (const migration of pending) applyMigration(databaseUrl, migration);
  return names;
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2).filter((argument) => argument !== "--");
    if (args.length > 1 || (args[0] !== undefined && args[0] !== "--expect-no-pending")) {
      throw new Error("Usage: pnpm run db:migrate [--expect-no-pending]");
    }
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error("DATABASE_URL is required");
    const applied = applyPendingMigrations(databaseUrl, args[0] === "--expect-no-pending");
    console.warn(applied.length > 0 ? `Applied: ${applied.join(", ")}` : "No pending migrations");
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Migration failed.");
    process.exitCode = 1;
  }
}
