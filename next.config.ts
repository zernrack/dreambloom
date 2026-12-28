import type { NextConfig } from "next";

import { supportQr, qrBuildDigest } from "./src/lib/env/support-qr";

// Sanitize before public environment substitution, including the CSP build.
if (process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256 !== undefined)
  process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256 = qrBuildDigest(
    process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256,
  );

const nextConfig: NextConfig = {
  async headers() {
    const dev = process.env.NODE_ENV === "development";
    const challenges = "https://challenges.cloudflare.com";
    const qr = supportQr(
      process.env.NEXT_PUBLIC_SUPPORT_QR_URL,
      process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256,
    );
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
      "img-src 'self' blob: data:",
      "font-src 'self' data:",
      "connect-src 'self' " +
        challenges +
        (qr ? " " + qr.src : "") +
        (dev ? " ws: wss:" : ""),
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
