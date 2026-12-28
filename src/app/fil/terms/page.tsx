import { publicMetadata } from "@/app/search";
import { TrustPage } from "@/components/trust-page";

export function generateMetadata() {
  return publicMetadata(
    "fil",
    "/terms",
    "Mga tuntunin sa paggamit | Dearbloom",
  );
}
export default function Page() {
  return <TrustPage topic="terms" />;
}
