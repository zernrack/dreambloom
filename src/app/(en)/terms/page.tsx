import { publicMetadata } from "@/app/search";
import { TrustPage } from "@/components/trust-page";

export function generateMetadata() {
  return publicMetadata("en", "/terms", "Terms of use | Dearbloom");
}
export default function Page() {
  return <TrustPage topic="terms" />;
}
