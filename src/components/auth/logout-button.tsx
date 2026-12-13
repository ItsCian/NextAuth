"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const { data: current } = await authClient.getSession();
    const { data } = await authClient.multiSession.listDeviceSessions();
    const others = (data ?? []).filter(
      (s: { session: { token: string } }) =>
        s.session.token !== current?.session.token,
    );

    if (current && others.length > 0) {
      // Another account is signed in: switch to it, then drop the current one
      await authClient.multiSession.setActive({
        sessionToken: others[0].session.token,
      });
      await authClient.multiSession.revoke({
        sessionToken: current.session.token,
      });
      router.refresh();
      return;
    }

    // Last account: normal sign out
    await authClient.signOut();
    router.replace("/login");
  }

  return (
    <Button type="button" variant="outline" onClick={handleLogout}>
      Log out
    </Button>
  );
}
