import type { Placement, PublicGarden } from "@/features/persistence/contracts";
export type Snapshot = PublicGarden & { closed: boolean };
export type Draft = { message: string; sender: string | null };
export type Intent = Placement & Draft & { requestId: string; layout: number };
export type Problem =
  | "missingGarden"
  | "plantInvalid"
  | "later"
  | "proof"
  | "plantUnavailable"
  | "differentNote";
export type Occupancy = Pick<
  Snapshot,
  "closed" | "flowers" | "count" | "available"
>;
type Failure = { error: Problem };
export type VisitReply = Failure | { garden: Snapshot; siteKey?: string };
export type PlantReply =
  | Failure
  | ({ garden: Occupancy } & (
      | { outcome: "created" | "replayed"; flower: Placement }
      | { outcome: "occupied" | "closed" | "full"; flower?: never }
    ));
export type Submission = { planting: Intent; captcha: string };
