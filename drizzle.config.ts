import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { defineConfig } from "drizzle-kit";
import { developmentUrl } from "./src/lib/env/development";
const offline =
  process.argv.includes("generate") || process.argv.includes("check");
if (!offline && existsSync(".env.local")) loadEnvFile(".env.local");
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/**/*.ts",
  out: "./drizzle",
  migrations: { schema: "dearbloom_migrations" },
  ...(!offline && { dbCredentials: { url: developmentUrl(process.env) } }),
});
