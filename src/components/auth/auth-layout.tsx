import type { ReactNode } from "react";

import { BubbleBackground } from "@/components/background/bubble-background";

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-svh flex-col items-center justify-center p-6 md:p-10">
      <div aria-hidden="true" className="fixed inset-0 -z-10">
        <BubbleBackground />
      </div>
      <div className="w-full max-w-sm md:max-w-4xl">{children}</div>
    </main>
  );
}
