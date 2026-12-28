import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test, expect } from "vitest";

test("production command isolates the operator file and validates before invoking Drizzle", () => {
  const cwd = mkdtempSync(join(tmpdir(), "dearbloom-migration-"));
  try {
    const file = join(cwd, ".env.migration.local");
    const marker = join(cwd, "invoked");
    mkdirSync(join(cwd, "node_modules/drizzle-kit"), { recursive: true });
    writeFileSync(
      join(cwd, "node_modules/drizzle-kit/bin.cjs"),
      `
 const assert=require("node:assert/strict");
 assert.deepEqual(process.argv.slice(2),["migrate","--config=drizzle.production.config.ts"]);
 assert.equal(process.env.DATABASE_URL,undefined);
 assert.equal(process.env.NEON_DEVELOPMENT_HOST,undefined);
 assert.equal(process.env.APP_ENV,"production");
 require("node:fs").writeFileSync("invoked","yes");
 `,
    );
    const settings = `APP_ENV=production
MIGRATION_DATABASE_URL=postgresql://operator:synthetic@ep-example.test.neon.tech/garden?sslmode=require
NEON_PRODUCTION_HOST=ep-example.test.neon.tech
MIGRATION_DATABASE=garden
MIGRATION_ROLE=operator
CONFIRM_MIGRATION=dearbloom:0003`;
    const run = (args: string[] = [], ci = "") =>
      spawnSync(
        "bun",
        ["--no-env-file", resolve("scripts/migrate-production.ts"), ...args],
        {
          cwd,
          encoding: "utf8",
          env: {
            NODE_ENV: "test",
            PATH: process.env.PATH,
            CI: ci,
            DATABASE_URL: "development",
            NEON_DEVELOPMENT_HOST: "local",
            APP_ENV: "development",
          },
        },
      );
    expect(run().status).toBe(1);
    for (const invalid of [
      settings.replace("dearbloom:0003", ""),
      settings.replace("0003", "0002"),
      settings.replace("ep-example.", "ep-example-pooler."),
      settings + "\nDATABASE_URL=wrong",
    ]) {
      writeFileSync(file, invalid);
      const result = run();
      expect(result.status).toBe(1);
      expect(result.stderr + result.stdout).not.toContain("synthetic");
    }
    writeFileSync(file, settings);
    expect(run([], "true").status).toBe(1);
    expect(run(["--other"]).status).toBe(1);
    expect(run(["--check"]).status).toBe(0);
    expect(existsSync(marker)).toBe(false);
    expect(run().status).toBe(0);
    expect(existsSync(marker)).toBe(true);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
