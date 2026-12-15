import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";

/** Body font, exposed as `--font-sans`. */
const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

/** Monospace font for code and keys, exposed as `--font-geist-mono`. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Default title and description, which pages can override. */
export const metadata: Metadata = {
  title: "NextAuth",
  // #if auth
  description: "Authentication starter built with Next.js and Better Auth",
  // #else
  // description: "Starter built with Next.js",
  // #endif
};

/** Root HTML shell: fonts, global styles and a full-height body. */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        inter.variable,
      )}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
