import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Terms of Service</h1>
      <p className="text-muted-foreground">
        Placeholder. Replace this page with your own terms before you launch.
      </p>
    </>
  );
}
