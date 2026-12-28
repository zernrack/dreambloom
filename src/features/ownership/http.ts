import "server-only";
import { preference, unsubscribe } from "../reminders/service";
import { cardSource } from "../cards/source";
import { openFlower } from "../reveal/service";
import { sql } from "drizzle-orm";
import { resend } from "@/lib/email/client";
import { requestSchema } from "./schemas";
import { digest } from "./tokens";
import { list, reserve } from "./store";
import { manage, type Internal } from "./services";
import { issue, consume } from "./challenges";
import type { Result } from "./contracts";

import {
  formStore,
  formContext,
  clientKey,
  headers,
  body,
  proof,
  type Env,
} from "@/lib/forms";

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
function setting(value: string | undefined, fallback: number, max: number) {
  const n = value === undefined ? fallback : Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max)
    throw new Error("Invalid policy");
  return n;
}
export async function handle(
  request: Request,
  env: Env,
  defer: (job: () => Promise<void>) => void,
) {
  try {
    const context = formContext(request, env);
    if (!context) return respond({ error: "denied" }, 403);
    const { local, origin } = context;
    const parsed = requestSchema.safeParse(
      await body(request).catch(() => null),
    );
    if (!parsed.success) return respond({ error: "invalid" }, 400);
    const { locale, command: cmd } = parsed.data;
    const secure = origin.protocol === "https:";
    const prefix = secure ? "__Host-db-" : "db-";
    const session = cookie(request, prefix + "owner");
    if ((cmd.action === "open" || cmd.action === "card") && !session)
      return respond({ error: "denied" }, 403);
    const flow = cookie(
      request,
      prefix + ("purpose" in cmd ? cmd.purpose : "none"),
    );
    const hash = await digest(session);
    const days = setting(env.OWNER_SESSION_DAYS, 30, 90);
    const siteKey = env.TURNSTILE_SITE_KEY;

    const store = formStore(env, local);
    const { db, sessions } = store;
    if (cmd.action === "card") {
      const card = await cardSource(store, hash, cmd.garden);
      return card
        ? Response.json({ card }, { headers })
        : respond({ error: "denied" }, 403);
    }
    if (cmd.action === "open") {
      const result = await openFlower(store, hash, cmd);
      if (typeof result === "string")
        return Response.json(
          { error: result },
          { headers, status: result === "invalid" ? 404 : 403 },
        );
      return Response.json({ letter: result }, { headers });
    }
    if (cmd.action === "list") {
      const items = session
        ? await list(store, hash, env.REMINDERS_ENABLED === "1")
        : [];
      return respond({
        items,
        serverTime: Date.now(),
        siteKey,
        origin: items.length ? origin.origin : undefined,
      });
    }
    if (
      cmd.action !== "logout" &&
      !(await reserve(
        store,
        "client:" + (await clientKey(request, env, local)) + ":" + cmd.action,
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
    if (cmd.action === "unsubscribe") {
      await unsubscribe(store, cmd.subscription);
      return respond({});
    }
    if (cmd.action === "reminders") {
      if (!session || (cmd.enabled && env.REMINDERS_ENABLED !== "1"))
        return respond({ error: "denied" }, 403);
      return (await preference(store, hash, cmd.garden, cmd.enabled, locale))
        ? respond({})
        : respond({ error: "denied" }, 403);
    }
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
    if (
      cmd.action === "send" &&
      !(await reserve(store, "mail:global", 120, 60))
    )
      return respond({ error: "later" }, 429);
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
