import type { PublicGarden } from "@/features/persistence/contracts";
export type Managed = {
  garden: PublicGarden & { closed: boolean; serverTime: number };
  email: string;
  verified: boolean;
  reminders?: boolean;
  revision: string;
  identitySession: boolean;
};
export type Feedback =
  | "invalid"
  | "denied"
  | "later"
  | "expired"
  | "provider"
  | "unavailable"
  | "past"
  | "duplicate"
  | "proof";
export type Result = {
  error?: Feedback;
  key?: string;
  invite?: string;
  items?: Managed[];
  serverTime?: number;
  origin?: string;
  siteKey?: string;
  seconds?: number;
  cooldown?: number;
};
