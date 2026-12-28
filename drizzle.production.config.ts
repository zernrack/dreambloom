// Operator-only entry point. Never load local files, Worker secrets or an ambient DATABASE_URL.
import { defineConfig } from "drizzle-kit";
import { migrationUrl } from "./src/lib/env/migration";
if (!process.argv.includes("migrate"))
  throw new Error("Migration command required");
const url = migrationUrl(process.env);
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/**/*.ts",
  out: "./drizzle",
  migrations: { schema: "dearbloom_migrations" },
  dbCredentials: { url },
});
