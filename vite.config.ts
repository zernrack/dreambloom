import { qrBuildDigest } from "./src/lib/env/support-qr";
import { defineConfig } from "vite";
import { kvDataAdapter } from "@vinext/cloudflare/cache/kv-data-adapter";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

// Sanitize before public environment substitution, including the CSP build.
if (process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256 !== undefined)
  process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256 = qrBuildDigest(
    process.env.NEXT_PUBLIC_SUPPORT_QR_SHA256,
  );

export default defineConfig({
  resolve: {
    alias: {
      "@/lib/env/runtime": new URL("./src/lib/env/worker.ts", import.meta.url)
        .pathname,
    },
  },
  plugins: [
    vinext({ cache: { data: kvDataAdapter() } }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
