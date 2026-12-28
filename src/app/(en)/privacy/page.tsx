import { publicMetadata } from "@/app/search";
import { TrustPage } from "@/components/trust-page";

export function generateMetadata() {
  return publicMetadata("en", "/privacy", "Privacy policy | Dearbloom");
}
export default function Page() {
  return <TrustPage topic="privacy" />;
}
