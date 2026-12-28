import { publicMetadata } from "../search";
import { en } from "@/lib/i18n/en";
import { Landing } from "../landing";

export function generateMetadata() {
  return publicMetadata("en", "/", en.homeTitle);
}
export default function Page() {
  return <Landing locale="en" />;
}
