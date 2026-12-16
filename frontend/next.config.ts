import type { NextConfig } from "next";

/**
 * Where the backend API runs. The browser never talks to it directly: every
 * request to /api/* on this site is forwarded there by the `rewrites` below.
 * That keeps auth cookies "first-party" (same domain), which is more secure and
 * works in every browser (Safari blocks third-party cookies).
 *
 * NOTE: rewrites are read at BUILD time, so set BACKEND_URL before `next build`.
 */
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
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
  // Don't advertise "X-Powered-By: Next.js".
  poweredByHeader: false,

  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },

  // Security headers for every page.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Don't let other sites put our pages in an <iframe> (clickjacking).
          { key: "X-Frame-Options", value: "DENY" },
          // Browsers must respect the content types we send.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Don't leak full URLs to other websites.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
