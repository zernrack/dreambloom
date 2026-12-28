import { databaseUrl } from "./database-url";
export function developmentUrl(env: Record<string, unknown>) {
  if (env.APP_ENV !== "development")
    throw new Error("Development environment required");
  return pinnedUrl(env);
}
export function pinnedUrl(
  env: Record<string, unknown>,
  usage: "runtime" | "migration" = "migration",
) {
  const production = env.APP_ENV === "production";
  const key = production ? "NEON_PRODUCTION_HOST" : "NEON_DEVELOPMENT_HOST";
  const other = production ? "NEON_DEVELOPMENT_HOST" : "NEON_PRODUCTION_HOST";
  if (env[other] !== undefined) throw new Error("Mixed database targets");
  const valid = databaseUrl.safeParse(env.DATABASE_URL);
  if (valid.success) {
    const url = new URL(valid.data);
    const host = env[key];
    if (
      typeof host === "string" &&
      /^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(host) &&
      !host.includes("-pooler.") &&
      (url.hostname === host ||
        (usage === "runtime" &&
          url.hostname === host.replace(".", "-pooler."))) &&
      (!url.port || url.port === "5432") &&
      url.searchParams.getAll("sslmode").length === 1 &&
      [...url.searchParams.keys()].every((k) =>
        ["sslmode", "channel_binding"].includes(k),
      ) &&
      ["require", "verify-full"].includes(url.searchParams.get("sslmode") ?? "")
    )
      return valid.data;
  }
  throw new Error(
    `Expected a Neon TLS URL matching the independently verified ${key}`,
  );
}
