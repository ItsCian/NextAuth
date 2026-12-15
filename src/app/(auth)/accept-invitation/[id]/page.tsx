import { Suspense } from "react";
import {
  AcceptInvitation,
  AcceptInvitationFallback,
} from "@/features/organizations/components/accept-invitation";

/**
 * Where organization invitation links point (see `sendInvitationEmail` in
 * `lib/auth/server.ts`). Works signed out too: the page offers to log in.
 *
 * `params` is passed on unawaited and read inside `<Suspense>`, so the page
 * shell stays prerendered and only the invitation streams in.
 */
export default function AcceptInvitationPage({
  params,
}: PageProps<"/accept-invitation/[id]">) {
  return (
    <Suspense fallback={<AcceptInvitationFallback />}>
      <AcceptInvitation params={params} />
    </Suspense>
  );
}
