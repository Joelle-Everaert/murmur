import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Agent rules live in CLAUDE.md; stop `next dev` from writing AGENTS.md.
  agentRules: false,
  devIndicators: false,
  // Let phones on the local network load dev assets (JS, HMR) from http://<lan-ip>:343.
  allowedDevOrigins: ["192.168.*.*"],
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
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
