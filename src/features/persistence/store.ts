import "server-only";
import { tables } from "@/db/schema/garden";
import type { createDb } from "@/db/client";
export function gardenStore(
  db: ReturnType<typeof createDb>,
  namespace = "dearbloom",
) {
  return { db, ...tables(namespace) };
}
export type Store = ReturnType<typeof gardenStore>;
// Driver errors can contain SQL parameters. Never return or log them.
export async function guarded<T>(operation: () => Promise<T>) {
  try {
    return await operation();
  } catch {
    throw new Error("Garden storage operation failed");
  }
}
