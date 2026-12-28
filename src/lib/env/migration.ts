import { pinnedUrl } from "./development";
export function migrationUrl(env: Record<string, string | undefined>) {
  if (
    env.APP_ENV !== "production" ||
    env.WORKERS_CI ||
    env.CI ||
    env.DATABASE_URL ||
    env.NEON_DEVELOPMENT_HOST ||
    env.CONFIRM_MIGRATION !== "dearbloom:0003"
  )
    throw new Error("Isolated approved migration environment required");

  const url = pinnedUrl({
    APP_ENV: "production",
    NEON_PRODUCTION_HOST: env.NEON_PRODUCTION_HOST,
    DATABASE_URL: env.MIGRATION_DATABASE_URL,
  });
  const target = new URL(url);
  if (
    !env.MIGRATION_ROLE ||
    !env.MIGRATION_DATABASE ||
    target.username !== encodeURIComponent(env.MIGRATION_ROLE) ||
    target.pathname !== "/" + encodeURIComponent(env.MIGRATION_DATABASE)
  )
    throw new Error("Migration role or database mismatch");

  return url;
}
