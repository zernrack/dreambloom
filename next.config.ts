import type { NextConfig } from "next";

import { supportQrUrl } from "./src/lib/env/support-qr";

const nextConfig: NextConfig = {
  async headers() {
    const dev = process.env.NODE_ENV === "development";
    const challenges = "https://challenges.cloudflare.com";
    const qr = supportQrUrl(process.env.NEXT_PUBLIC_SUPPORT_QR_URL);
    const policy = [
      "default-src 'self'",
      "base-uri 'none'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "form-action 'self'",
      "script-src 'self' 'unsafe-inline' " +
        challenges +
        (dev ? " 'unsafe-eval'" : ""),
      "script-src-attr 'none'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' blob: data:" + (qr ? " " + qr : ""),
      "font-src 'self' data:",
      "connect-src 'self' " + challenges + (dev ? " ws: wss:" : ""),
      "frame-src " + challenges,
      "worker-src 'self' blob:",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: policy },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "same-origin" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), web-share=(self)",
          },
        ],
      },
      ...["/create", "/recover", "/my-gardens"].flatMap((path) =>
        [path, "/fil" + path].map((source) => ({
          source,
          headers: [{ key: "Cache-Control", value: "private, no-store" }],
        })),
      ),
    ];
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
