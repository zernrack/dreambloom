import { publicMetadata } from "@/app/search";
import { Garden } from "@/features/garden/garden";

export function generateMetadata() {
  return publicMetadata("en", "/preview/garden", "Garden preview | Dearbloom");
}
export default function GardenPage() {
  return <Garden />;
}
