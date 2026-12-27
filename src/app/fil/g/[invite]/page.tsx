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
    "fil",
    configuredOrigin(env.APP_URL, env.APP_ENV),
    (await params).invite,
  );
}
export { default } from "../../../(en)/g/[invite]/page";
