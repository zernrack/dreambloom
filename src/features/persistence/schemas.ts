import { z } from "zod";
import { clearing, clearings, species } from "@/features/garden/model";
import {
  isAppearance,
  defaultKeeper,
  type Appearance,
} from "@/features/garden/sanctuary";
import { isZone } from "@/lib/schedule";
import { validText, limits } from "@/lib/text";
const content = (limit: number, optional = false) =>
  z.string().refine((v) => validText(v, limit) && (optional || !!v.trim()));
export const customization = z.strictObject({
  welcome: content(limits.welcome, true).default(""),
  keeperName: content(limits.keeper, true).default(""),
  keeper: z.custom<Appearance>(isAppearance).default(defaultKeeper),
});
export const gardenInput = customization.extend({
  name: content(limits.garden),
  season: z.int().min(2000).max(9999),
  zone: z.string().refine(isZone),
});
export const planting = z
  .strictObject({
    requestId: z.uuidv4(),
    layout: z.literal(clearing.version),
    area: z.int().nonnegative(),
    spot: z.int().nonnegative(),
    species: z.enum(
      species as [(typeof species)[number], ...(typeof species)[number][]],
    ),
    message: content(limits.message),
    sender: content(limits.sender).nullable().default(null),
  })
  .refine(({ area, spot }) => clearings[area]?.slots.includes(spot) === true);
export const contribution = planting.safeExtend({ gardenId: z.uuid() });
export function validated<T>(schema: z.ZodType<T>, value: unknown) {
  const result = schema.safeParse(value);
  if (!result.success) throw new Error("Invalid persistence input");
  return result.data;
}
