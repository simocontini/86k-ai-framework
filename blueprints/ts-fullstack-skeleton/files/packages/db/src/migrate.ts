/**
 * Applies versioned SQL migrations in name order and records them in schema_migrations (DB-1, DB-2).
 * Uses psql so the skeleton needs no database driver; swap in your driver of choice via an ADR.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const MIGRATIONS_DIR = path.join(import.meta.dirname, "..", "migrations");

/**
 * Runs SQL through psql against DATABASE_URL.
 * @param databaseUrl connection string
 * @param sql statements to run
 * @returns psql output (tuples only)
 */
function runSql(databaseUrl: string, sql: string): string {
  return execFileSync("psql", [databaseUrl, "-v", "ON_ERROR_STOP=1", "-At", "-c", sql], { encoding: "utf8" });
}

/**
 * Applies every migration not yet recorded, each in its own transaction.
 * @param databaseUrl connection string
 * @returns names of the applied migrations
 */
export function applyPendingMigrations(databaseUrl: string): string[] {
  const files = existsSync(MIGRATIONS_DIR) ? readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith(".sql")) : [];
  if (files.length === 0) return [];
  runSql(databaseUrl, "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const applied = new Set(runSql(databaseUrl, "SELECT name FROM schema_migrations").split("\n").filter(Boolean));
  const pending = files.filter((name) => !applied.has(name)).sort();
  for (const name of pending) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, name), "utf8");
    runSql(databaseUrl, `BEGIN;\n${sql}\nINSERT INTO schema_migrations (name) VALUES ('${name.replaceAll("'", "''")}');\nCOMMIT;`);
  }
  return pending;
}

if (import.meta.main) {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");
  const applied = applyPendingMigrations(databaseUrl);
  console.warn(applied.length > 0 ? `Applied: ${applied.join(", ")}` : "No pending migrations");
}
