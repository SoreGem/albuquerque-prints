import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  // Let the dev server's live-reload websocket (/_next/hmr) work when the site is opened
  // through the LAN address (e.g. http://192.168.1.8:3000, for testing on a phone),
  // not only through http://localhost:3000.
  allowedDevOrigins: ["192.168.*.*"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
        pathname: "/**",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
      },
    },
  },
};

export default nextConfig;

// Makes Cloudflare bindings (R2 bucket, etc.) available during `next dev`.
initOpenNextCloudflareForDev();
