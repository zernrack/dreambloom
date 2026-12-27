import { readMigrationFiles } from "drizzle-orm/migrator";
import { createDb } from "@/db/client";
import { developmentUrl } from "@/lib/env/development";
import { gardenStore, type Store } from "@/features/persistence/store";
export async function isolated(
  run: (s: Store, namespace: string) => Promise<void>,
) {
  developmentUrl(process.env);
  const db = createDb(process.env),
    namespace = "test_" + crypto.randomUUID().replaceAll("-", "");
  const client = db.$client;
  const statements = readMigrationFiles({ migrationsFolder: "drizzle" })
    .flatMap((m) => m.sql)
    .filter((s) => s.trim());
  try {
    await client.transaction(
      statements.map((s) =>
        client.query(s.replaceAll('"dearbloom"', '"' + namespace + '"')),
      ),
    );
  } catch {
    throw new Error("Development migration failed");
  }
  try {
    await run(gardenStore(db, namespace), namespace);
  } finally {
    await client.query('DROP SCHEMA "' + namespace + '" CASCADE');
  }
}
