import "server-only";
import { invitationId } from "@/features/invitations/links";
import { z } from "zod";
import { eq } from "drizzle-orm";
import {
  body,
  formContext,
  clientKey,
  formStore,
  headers,
  proof,
  type Env,
} from "@/lib/forms";
import { reserve } from "@/features/ownership/store";
import { publicPlacement } from "@/features/persistence/contracts";
import { planting } from "@/features/persistence/schemas";
import { readPublicGarden } from "@/features/persistence/selectors";
import { contribute, priorContribution } from "@/features/persistence/services";
import type { VisitReply, PlantReply } from "./contracts";

const invite = z.strictObject({ invite: invitationId });
const requestSchema = z.union([
  invite,
  invite.extend({
    captcha: z.string().max(2048),
    planting,
  }),
]);
function respond(reply: VisitReply | PlantReply, status = 200) {
  return Response.json(reply, { headers, status });
}
export async function gardenRequest(request: Request, env: Env) {
  try {
    const context = formContext(request, env);
    if (!context) return respond({ error: "plantInvalid" }, 403);
    const parsed = requestSchema.safeParse(
      await body(request).catch(() => null),
    );
    if (!parsed.success) return respond({ error: "plantInvalid" }, 400);
    const data = parsed.data;
    const { origin, local } = context;
    const store = formStore(env, local);
    const siteKey = env.TURNSTILE_SITE_KEY;
    const read = () => readPublicGarden(store, data.invite);
    if (!("planting" in data)) {
      const garden = await read();
      return garden
        ? respond({ garden, siteKey, origin: origin.origin })
        : respond({ error: "missingGarden" }, 404);
    }

    const client = await clientKey(request, env, local);
    if (!(await reserve(store, "plant:" + client, 30, 600)))
      return respond({ error: "later" }, 429);
    const { db, gardens } = store;
    const [target] = await db
      .select({ gardenId: gardens.id })
      .from(gardens)
      .where(eq(gardens.inviteId, data.invite));
    if (!target) return respond({ error: "missingGarden" }, 404);
    const p = { ...data.planting, ...target };
    const prior = await priorContribution(store, p);
    if (!prior) {
      if (
        !(local && env.ALLOW_LOCAL_FORMS === "yes") &&
        (!siteKey ||
          !env.TURNSTILE_SECRET_KEY ||
          !(await proof(
            env.TURNSTILE_SECRET_KEY,
            data.captcha,
            origin.hostname,
            "plant",
          )))
      )
        return respond({ error: "proof" }, 403);
      if (
        !(await reserve(
          store,
          "plant-bed:" + client + ":" + data.invite,
          12,
          600,
        )) ||
        !(await reserve(store, "bed:" + data.invite, 60, 60))
      )
        return respond({ error: "later" }, 429);
    }
    const outcome = prior ?? (await contribute(store, p));
    if (outcome === "conflict") return respond({ error: "differentNote" }, 409);
    const snapshot = await read();
    if (!snapshot) return respond({ error: "missingGarden" }, 404);
    const { closed, count, available, flowers } = snapshot;
    const garden = {
      serverTime: snapshot.serverTime,
      closed,
      count,
      available,
      flowers,
    };
    if (outcome === "created" || outcome === "replayed")
      return respond({ garden, outcome, flower: publicPlacement(p) });
    return respond(
      { garden, outcome: closed ? "closed" : available ? outcome : "full" },
      409,
    );
  } catch {
    return respond({ error: "plantUnavailable" }, 503);
  }
}
