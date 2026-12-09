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
