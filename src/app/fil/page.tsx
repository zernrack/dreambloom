import { publicMetadata } from "../search";
import { fil } from "@/lib/i18n/fil";
import { Landing } from "../landing";

export function generateMetadata() {
  return publicMetadata("fil", "/", fil.homeTitle);
}
export default function Page() {
  return <Landing locale="fil" />;
}
