import type { Appearance } from "../sanctuary";
import { blocks } from "./botany";
import { keeperModel } from "./keeper-model";

export function character(a: Appearance) {
  return keeperModel(a, blocks);
}
