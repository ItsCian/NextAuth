"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function SettingsButton() {
  const router = useRouter();
  return (
    <Button type="button" onClick={() => router.push("/settings")}>
      Settings
    </Button>
  );
}
