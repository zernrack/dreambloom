import { Suspense } from "react";
import { Invitation } from "@/features/contributions/client";
import { invitationMetadata } from "@/features/invitations/links";
export const metadata = invitationMetadata("en");
export default function Page() {
  return (
    <Suspense fallback={<p>Dearbloom</p>}>
      <Invitation />
    </Suspense>
  );
}
