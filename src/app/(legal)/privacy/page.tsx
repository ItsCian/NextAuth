import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

/** Privacy policy placeholder. Replace with your own before going live. */
export default function PrivacyPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Privacy Policy</h1>
      <p className="text-muted-foreground">
        Placeholder. Replace this page with your own privacy policy before you
        launch.
      </p>
    </>
  );
}
