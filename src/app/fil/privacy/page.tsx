import { publicMetadata } from "@/app/search";
import { TrustPage } from "@/components/trust-page";

export function generateMetadata() {
  return publicMetadata(
    "fil",
    "/privacy",
    "Patakaran sa pagkapribado | Dearbloom",
  );
}
export default function Page() {
  return <TrustPage topic="privacy" />;
}
