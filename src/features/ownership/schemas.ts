import { clearings } from "../garden/model";
import { z } from "zod";
import { gardenInput } from "@/features/persistence/schemas";
export const email = z
  .string()
  .trim()
  .max(254)
  .pipe(z.email())
  .transform((value) => {
    const [local, domain] = value.split("@");
    return local + "@" + domain.toLowerCase();
  });
const garden = z.uuid();
const captcha = z.string().max(2048).default("");
const purpose = z.enum(["verify", "recover"]);
export const command = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("reminders"),
    garden,
    enabled: z.boolean(),
  }),
  z.strictObject({
    action: z.literal("unsubscribe"),
    subscription: z.uuidv4(),
  }),
  z.strictObject({ action: z.literal("card"), garden }),
  z.strictObject({ action: z.literal("list") }),
  z
    .strictObject({
      action: z.literal("open"),
      garden,
      area: z.int().nonnegative(),
      spot: z.int().nonnegative(),
    })
    .refine(({ area, spot }) => clearings[area]?.slots.includes(spot) === true),
  z.strictObject({
    action: z.literal("create"),
    input: gardenInput,
    email,
    key: z.uuid(),
    captcha,
  }),
  z.strictObject({
    action: z.literal("edit"),
    garden,
    input: gardenInput.omit({ season: true, zone: true }).required(),
  }),
  z.strictObject({ action: z.literal("correct"), garden, email }),
  z.strictObject({ action: z.literal("replace"), garden, revision: z.uuid() }),
  z.strictObject({
    action: z.literal("redeem"),
    code: z.string().max(80),
    captcha,
  }),
  z.strictObject({
    action: z.literal("send"),
    purpose,
    garden: garden.optional(),
    email: email.optional(),
    captcha,
  }),
  z.strictObject({
    action: z.literal("confirm"),
    purpose,
    garden: garden.optional(),
    code: z.string().regex(/^\d{6}$/),
  }),
  z.strictObject({ action: z.literal("logout") }),
]);
export const requestSchema = z.strictObject({
  locale: z.enum(["en", "fil"]),
  command,
});
export type Command = z.output<typeof command>;
