import type { NextConfig } from "next";

// NEXT_PUBLIC_ values are copied into the site while it builds, so adding one later needs a new deploy.
if (process.env.NODE_ENV === "production" && !process.env.NEXT_PUBLIC_PRIVY_APP_ID) {
  console.warn("\nWARNING: NEXT_PUBLIC_PRIVY_APP_ID is not set. People outside MiniPay will not be able to sign in.\n");
}

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
