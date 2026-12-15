import type { NextConfig } from "next";

/**
 * - `cacheComponents`: static shell with dynamic parts streamed in
 *   `<Suspense>`. Layouts must always render their children.
 * - `partialPrefetching`: prefetches that static shell on link hover.
 * - `reactCompiler`: memoizes components automatically.
 * - The turbopack rule runs Tailwind v4 on every CSS file.
 */
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
