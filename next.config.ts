import type { NextConfig } from "next";

// Static export for GitHub Pages. Cache Components and Partial Prefetching
// are not supported with `output: "export"`, so they stay off.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // Use the same Tailwind loader with Webpack's built-in CSS handling.
  webpack(config) {
    for (const rule of config.module.rules) {
      for (const cssRule of rule.oneOf ?? []) {
        if (Array.isArray(cssRule.use) && cssRule.use.some(
          (entry: { loader?: string }) => entry.loader?.includes("postcss-loader"),
        )) {
          cssRule.use.push({ loader: "@tailwindcss/turbopack" });
        }
      }
    }
    return config;
  },
  // Inlined at build time, so the server HTML and the browser agree on
  // where "Present" ends on the experience timeline.
  env: { BUILD_MONTH: new Date().toISOString().slice(0, 7) },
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
