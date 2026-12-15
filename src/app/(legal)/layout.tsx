/** Narrow reading column for the legal pages, with a link back to login. */
export default function LegalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 p-6 md:p-10">
      {children}
      <a href="/login" className="text-sm underline underline-offset-4">
        Back to log in
      </a>
    </main>
  );
}
