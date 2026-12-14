"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

type DeviceSession = {
  session: { token: string };
  user: { name: string; email: string };
};

async function fetchSessions(): Promise<DeviceSession[]> {
  const { data } = await authClient.multiSession.listDeviceSessions();
  return (data ?? []) as DeviceSession[];
}

export function AccountSwitcher() {
  const router = useRouter();
  const { data: current } = authClient.useSession();
  const activeToken = current?.session.token;
  const [sessions, setSessions] = useState<DeviceSession[]>([]);

  useEffect(() => {
    if (!activeToken) {
      setSessions([]);
      return;
    }
    let cancelled = false;
    fetchSessions().then((list) => {
      if (!cancelled) setSessions(list);
    });
    return () => {
      cancelled = true;
    };
  }, [activeToken]);

  async function switchTo(sessionToken: string) {
    await authClient.multiSession.setActive({ sessionToken });
    router.refresh();
  }

  async function remove(sessionToken: string) {
    await authClient.multiSession.revoke({ sessionToken });
    setSessions(await fetchSessions());
    router.refresh();
  }

  if (sessions.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium">Accounts on this device</p>
      {sessions.map((s) => {
        const isActive = s.session.token === activeToken;
        return (
          <div key={s.session.token} className="flex items-center gap-2">
            <Button
              type="button"
              variant={isActive ? "secondary" : "outline"}
              disabled={isActive}
              onClick={() => switchTo(s.session.token)}
              className="h-auto flex-1 justify-start py-2 text-left"
            >
              <span className="flex flex-col items-start">
                <span className="text-sm">{s.user.name}</span>
                <span className="text-xs text-muted-foreground">
                  {s.user.email}
                  {isActive && " • active"}
                </span>
              </span>
            </Button>
            {!isActive && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => remove(s.session.token)}
              >
                Remove
              </Button>
            )}
          </div>
        );
      })}
    </div>
  );
}
