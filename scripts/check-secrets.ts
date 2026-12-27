// Local offline check. Never echo values, matched text, or environment contents.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync, lstatSync } from "node:fs";
import { join } from "node:path";
const keys = [
  "DATABASE_URL",
  "EMAIL_CHALLENGE_SECRET",
  "TURNSTILE_SECRET_KEY",
  "RESEND_API_KEY",
  "CLOUDFLARE_API_TOKEN",
];
const secrets = keys.flatMap((k) => {
  const v = process.env[k];
  return v && v.length >= 12 ? [v] : [];
});
const patterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[a-zA-Z0-9]{36,}|github_pat_[a-zA-Z0-9_]{40,}|re_[a-zA-Z0-9_-]{28,})\b/,
  /postgres(?:ql)?:\/\/[^\s:/]+:[^\s@/]+@[^\s/]+\.neon\.tech/i,
];
function check(file: string) {
  if (!lstatSync(file).isFile()) return;
  const text = readFileSync(file, "utf8");
  if (
    secrets.some((s) => text.includes(s)) ||
    patterns.some((p) => p.test(text))
  ) {
    console.error("Review potential credential in", file);
    process.exitCode = 1;
  }
}
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
files.forEach(check);
console.log(files.length, "tracked paths checked");
for (const dir of [
  ".next/static",
  ".cloudflare/output/v1/workers/default/assets",
]) {
  const assets = readdirSync(dir, { recursive: true, encoding: "utf8" });
  if (!assets.length) throw new Error("Build assets required");
  assets.forEach((f) => check(join(dir, f)));
  console.log(dir, assets.length, "entries checked");
}
