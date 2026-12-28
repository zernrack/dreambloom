import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { migrationUrl } from "../src/lib/env/migration";
import journal from "../drizzle/meta/_journal.json";

function stop(reason: string): never {
  console.error(reason);
  process.exit(1);
}

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== "--check"))
  stop("Usage: bun run db:migrate:prod [--check]");
if (process.env.CI || process.env.WORKERS_CI)
  stop("Production migrations require a local operator.");
if (journal.entries.at(-1)?.tag !== "0004_reveal_reminders")
  stop("Review the new migration target before proceeding.");

const file = ".env.migration.local";
const keys = [
  "APP_ENV",
  "MIGRATION_DATABASE_URL",
  "NEON_PRODUCTION_HOST",
  "MIGRATION_DATABASE",
  "MIGRATION_ROLE",
  "CONFIRM_MIGRATION",
];
function loadTarget() {
  try {
    const values = parseEnv(readFileSync(file, "utf8"));
    if (Object.keys(values).some((key) => !keys.includes(key)))
      stop(
        "Unexpected setting in .env.migration.local. Use only the migration template fields.",
      );
    for (const key of keys)
      if (!values[key]) stop(`Missing ${key} in ${file}.`);
    migrationUrl(values);
    return values;
  } catch {
    stop(
      "Check .env.migration.local against .env.migration.example. Verify the direct TLS URL, production host, database, role and confirmation.",
    );
  }
}
const target = loadTarget();
if (args[0] === "--check") {
  console.log(
    "Local production settings match target 0004. No database connection or migration attempted.",
  );
} else {
  // Bun's parent process may have loaded development settings. Never forward them.
  const result = spawnSync(
    "node",
    [
      "node_modules/drizzle-kit/bin.cjs",
      "migrate",
      "--config=drizzle.production.config.ts",
    ],
    {
      env: {
        NODE_ENV: "production",
        PATH: process.env.PATH,
        DOTENV_CONFIG_PATH: file,
        ...target,
      },
      stdio: "inherit",
    },
  );
  if (result.status !== 0)
    stop(
      "Migration command failed. Inspect the journal and schema before retrying.",
    );
}
