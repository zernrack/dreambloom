import { Suspense } from "react";
import { Invitation } from "@/features/contributions/client";
export const metadata = { robots: { index: false, follow: false } };
export default function Page() {
  return (
    <Suspense fallback={<p>Dearbloom</p>}>
      <Invitation />
    </Suspense>
  );
}
