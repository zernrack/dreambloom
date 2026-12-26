import type { Species } from "@/features/garden/model";
import type { Appearance } from "@/features/garden/sanctuary";
export type Placement = { area: number; spot: number; species: Species };
export type PublicGarden = {
  inviteId: string;
  name: string;
  theme: string;
  layout: number;
  season: number;
  zone: string;
  instant: string;
  welcome: string;
  keeperName: string;
  keeper: Appearance;
  flowers: Placement[];
  count: number;
  available: number;
};
export function publicPlacement({ area, spot, species }: Placement): Placement {
  return { area, spot, species };
}
export function publicKeeper({
  visible,
  skin,
  hair,
  shade,
  outfit,
  fabric,
  accessory,
  eyewear,
}: Appearance): Appearance {
  return { visible, skin, hair, shade, outfit, fabric, accessory, eyewear };
}
