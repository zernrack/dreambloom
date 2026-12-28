import { publicMetadata } from "@/app/search";
import { TrustPage } from "@/components/trust-page";

export function generateMetadata() {
  return publicMetadata("fil", "/support", "Tulong sa hardin | Dearbloom");
}
export default function Page() {
  return <TrustPage topic="support" />;
}
