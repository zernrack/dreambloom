import { Suspense } from "react";
import { Invitation } from "@/features/contributions/client";
import { env } from "@/lib/env/runtime";
import {
  configuredOrigin,
  invitationMetadata,
} from "@/features/invitations/links";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ invite: string }>;
}) {
  return invitationMetadata(
    "en",
    configuredOrigin(env.APP_URL, env.APP_ENV),
    (await params).invite,
  );
}
export default function Page() {
  return (
    <Suspense fallback={<p>Dearbloom</p>}>
      <Invitation />
    </Suspense>
  );
}
