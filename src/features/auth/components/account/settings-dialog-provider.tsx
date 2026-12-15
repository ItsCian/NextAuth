"use client";

import { createContext, type ReactNode, useContext, useState } from "react";
import {
  SettingsDialog,
  type SettingsSection,
} from "@/features/auth/components/account/settings-dialog";
import { authClient } from "@/lib/auth/client";

interface SettingsDialogContextValue {
  /**
   * Opens the settings dialog.
   *
   * @param section - Section to show first. Defaults to the profile.
   */
  openSettings: (section?: SettingsSection) => void;
}

/** `null` outside the provider, so the hook can report the mistake. */
const SettingsDialogContext = createContext<SettingsDialogContextValue | null>(
  null,
);

/**
 * Holds the one settings dialog of the signed-in area, so any component
 * (the sidebar, the avatar menu…) can open it with {@link useSettingsDialog}.
 */
export function SettingsDialogProvider({ children }: { children: ReactNode }) {
  const { data: session } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<SettingsSection>("profile");
  // Bumped on every open, so the dialog starts on the requested section.
  const [openCount, setOpenCount] = useState(0);

  function openSettings(next: SettingsSection = "profile") {
    setSection(next);
    setOpenCount((n) => n + 1);
    setOpen(true);
  }

  return (
    <SettingsDialogContext value={{ openSettings }}>
      {children}
      {session && (
        <SettingsDialog
          // New user or new opening: start fresh, nothing carried over
          key={`${session.user.id}-${openCount}`}
          open={open}
          onOpenChange={setOpen}
          defaultSection={section}
          user={{
            id: session.user.id,
            name: session.user.name,
            email: session.user.email,
            image: session.user.image,
            // #if twofactor
            twoFactorEnabled: !!session.user.twoFactorEnabled,
            // #endif
          }}
        />
      )}
    </SettingsDialogContext>
  );
}

/**
 * Opens the settings dialog from anywhere inside {@link SettingsDialogProvider}.
 *
 * @throws If used outside the provider.
 */
export function useSettingsDialog() {
  const context = useContext(SettingsDialogContext);
  if (!context)
    throw new Error(
      "useSettingsDialog must be used inside <SettingsDialogProvider>.",
    );
  return context;
}
