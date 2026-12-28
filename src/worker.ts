import handler from "vinext/server/fetch-handler";
import { createDb } from "./db/client";
import { gardenStore } from "./features/persistence/store";
import { configuredOrigin } from "./features/invitations/links";
import { dispatch } from "./features/reminders/service";
import { resend } from "./lib/email/client";
import type { Env } from "./lib/forms";

export * from "vinext/server/fetch-handler";
const worker = {
  ...handler,
  async scheduled(_event: unknown, env: Env) {
    if (env.APP_ENV !== "production" || env.REMINDERS_ENABLED !== "1") return;
    const origin = configuredOrigin(env.APP_URL, env.APP_ENV);
    if (!origin || !env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL)
      throw new Error("Missing reminder configuration");
    try {
      const { accepted, failed } = await dispatch(
        gardenStore(createDb(env)),
        origin.origin,
        resend(env),
      );
      if (accepted || failed)
        console.info("Reveal reminders", { accepted, failed });
    } catch {
      throw new Error("Reminder delivery unavailable");
    }
  },
};

export default worker;
