import "server-only";
import { sql } from "drizzle-orm";
import { createDb } from "@/db/client";
import { gardenStore } from "@/features/persistence/store";
import { resend } from "@/lib/email/client";
import { requestSchema } from "./schemas";
import { digest } from "./tokens";
import { list, reserve } from "./store";
import { manage, type Internal } from "./services";
import { issue, consume } from "./challenges";
import type { Result } from "./contracts";

type Env = Record<string, string | undefined>;
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Cloudflare-CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
function respond(result: Result, status = 200) {
  return Response.json(result, { headers, status });
}
function cookie(request: Request, name: string) {
  const pair = request.headers
    .get("cookie")
    ?.split(/;\s*/)
    .find((pair) => pair.startsWith(name + "="));
  const value = pair?.slice(name.length + 1);
  return value && /^[0-9a-f]{64}$/.test(value) ? value : "";
}
export async function body(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0,
    text = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16384) {
      await reader.cancel();
      return;
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}
function setting(value: string | undefined, fallback: number, max: number) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw new Error("Invalid policy");
  return n;
}
export async function proof(
  secret: string,
  response: string,
  hostname: string,
  action: string,
) {
  if (!response) return false;
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({ secret, response }),
      signal: AbortSignal.timeout(5000),
      redirect: "error",
      cache: "no-store",
    },
  );
  if (!res.ok) return false;
  const result = (await res.json()) as {
    success: boolean;
    hostname: string;
    action: string;
  };
  return (
    result.success === true &&
    result.hostname === hostname &&
    result.action === action
  );
}
export async function handle(
  request: Request,
  env: Env,
  defer: (job: () => Promise<void>) => void,
) {
  try {
    const origin = new URL(env.APP_URL!);
    const local =
      env.APP_ENV === "development" &&
      ["127.0.0.1", "localhost"].includes(origin.hostname);
    if (
      request.headers.get("origin") !== origin.origin ||
      (request.headers.get("host") ?? new URL(request.url).host) !==
        origin.host ||
      !/^application\/json(?:;|$)/i.test(
        request.headers.get("content-type") ?? "",
      ) ||
      (!local && origin.protocol !== "https:") ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      return respond({ error: "denied" }, 403);
    const parsed = requestSchema.safeParse(
      await body(request).catch(() => null),
    );
    if (!parsed.success) return respond({ error: "invalid" }, 400);
    const { locale, command: cmd } = parsed.data;
    const secure = origin.protocol === "https:";
    const prefix = secure ? "__Host-db-" : "db-";
    const session = cookie(request, prefix + "owner");
    const flow = cookie(
      request,
      prefix + ("purpose" in cmd ? cmd.purpose : "none"),
    );
    const hash = await digest(session);
    const days = setting(env.OWNER_SESSION_DAYS, 30, 90);
    const siteKey = env.TURNSTILE_SITE_KEY;
    const client = local
      ? "local"
      : request.headers.get("CF-Connecting-IP") || "shared";
    const namespace =
      local && /^test_[a-f0-9]{32}$/.test(env.OWNER_TEST_SCHEMA ?? "")
        ? env.OWNER_TEST_SCHEMA
        : undefined;
    const store = gardenStore(createDb(env), namespace);
    const { db, sessions } = store;
    if (cmd.action === "list")
      return respond({
        items: session ? await list(store, hash) : [],
        siteKey,
      });
    if (
      !(await reserve(
        store,
        "client:" + client + ":" + cmd.action,
        cmd.action === "create"
          ? 10
          : cmd.action === "redeem"
            ? 12
            : cmd.action === "send"
              ? 15
              : 60,
        3600,
      ))
    )
      return respond({ error: "later" }, 429);
    if ("captcha" in cmd && !(local && env.ALLOW_LOCAL_FORMS === "yes")) {
      if (
        !siteKey ||
        !env.TURNSTILE_SECRET_KEY ||
        !(await proof(
          env.TURNSTILE_SECRET_KEY,
          cmd.captcha,
          origin.hostname,
          cmd.action,
        ))
      )
        return respond({ error: "proof" }, 403);
    }
    let result: Internal;
    if (cmd.action === "logout") {
      await db.execute(
        sql`update ${sessions} set revoked=now() where digest=${hash}`,
      );
      result = { session: "" };
    } else if (cmd.action === "send" || cmd.action === "confirm") {
      const secret = env.EMAIL_CHALLENGE_SECRET;
      if (!secret || secret.length < 32)
        return respond({ error: "unavailable" }, 503);
      const settings = {
        secret,
        days,
        minutes: setting(env.EMAIL_CODE_MINUTES, 10, 30),
        attempts: setting(env.EMAIL_CODE_ATTEMPTS, 5, 10),
        cooldown: setting(env.EMAIL_RESEND_SECONDS, 60, 600),
      };
      const ctx = { store, settings, hash, locale, mail: resend(env), defer };
      result =
        cmd.action === "send"
          ? await issue(ctx, cmd)
          : await consume(ctx, cmd, flow);
    } else result = await manage(store, hash, cmd, locale, days);
    const { session: next, flow: issued, ...safe } = result;
    const response = respond(safe);
    const set = (name: string, value: string, ttl: number) =>
      response.headers.append(
        "Set-Cookie",
        `${prefix}${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${ttl}${secure ? "; Secure" : ""}`,
      );
    if (next !== undefined) set("owner", next, next ? days * 86400 : 0);
    if (issued && "purpose" in cmd) set(cmd.purpose, issued, safe.seconds!);
    if (next !== undefined) {
      set("verify", "", 0);
      set("recover", "", 0);
    }
    return response;
  } catch {
    return respond({ error: "unavailable" }, 503);
  }
}
