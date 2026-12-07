/**
 * The only module that reads the environment (ARC-10). Validated once at startup.
 */

export interface AppConfig {
  port: number;
  databaseUrl: string;
}

/**
 * Parses and validates the configuration.
 * @param env environment variables (pass `process.env`)
 * @returns validated configuration
 * @throws Error listing every missing or invalid variable
 */
export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const port = Number(env.PORT ?? "8080");
  const problems = [
    Number.isInteger(port) && port > 0 ? null : "PORT must be a positive integer",
    env.DATABASE_URL ? null : "DATABASE_URL is required",
  ].filter((problem): problem is string => problem !== null);
  if (problems.length > 0) throw new Error(`Invalid configuration: ${problems.join("; ")}`);
  return { port, databaseUrl: env.DATABASE_URL ?? "" };
}
