import "server-only";
import { pinnedUrl } from "@/lib/env/development";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { readServerEnv } from "@/lib/env/server";

// Pass a single runtime's bindings. Never merge in another environment.
export function createDb(bindings: object) {
  const { DATABASE_URL, APP_ENV } = readServerEnv(bindings);
  if (APP_ENV !== "production") pinnedUrl({ ...bindings });
  return drizzle(neon(DATABASE_URL));
}
