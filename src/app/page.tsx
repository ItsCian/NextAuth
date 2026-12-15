"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Entry point with no content of its own: sends visitors to the dashboard,
 * which in turn sends signed-out visitors to the login page.
 */
export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return null;
}
