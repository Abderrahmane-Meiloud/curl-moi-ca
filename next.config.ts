import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // cacheComponents/partialPrefetching intentionally left off: Phase 01 relies on
  // per-request header negotiation (User-Agent/Accept) and explicit no-store
  // caching, which is simpler to reason about without implicit caching boundaries.
  // The on-screen "Dev Tools" indicator is end-user-visible UI chrome we don't
  // want in this polished build, and it was also found (Phase 07) to overlap
  // the mobile menu toggle on narrow viewports, intercepting clicks.
  devIndicators: false,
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
