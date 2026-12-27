import "server-only";
import { configuredOrigin } from "@/features/invitations/links";
import { createDb } from "@/db/client";
import { gardenStore } from "@/features/persistence/store";
export type Env = Record<string, string | undefined>;
export const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Cloudflare-CDN-Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};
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
export function formContext(request: Request, env: Env) {
  const origin = configuredOrigin(env.APP_URL, env.APP_ENV);
  if (!origin) return;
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
    return;
  return { origin, local };
}
export function formStore(env: Env, local: boolean) {
  const namespace =
    local && /^test_[a-f0-9]{32}$/.test(env.OWNER_TEST_SCHEMA ?? "")
      ? env.OWNER_TEST_SCHEMA
      : undefined;
  return gardenStore(createDb(env), namespace);
}
