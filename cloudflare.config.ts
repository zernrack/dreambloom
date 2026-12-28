import {
  bindings,
  triggers,
  defineConfig,
  defineWorker,
  type ConfigContext,
} from "cf/config";
import { loadEnv } from "vite";

const productionDomain =
  process.env.DEARBLOOM_PRODUCTION_DOMAIN ?? "dearbloom.app";
if (
  !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(productionDomain) ||
  productionDomain.endsWith(".localhost")
)
  throw new Error("Invalid production domain");

function isPreviewTarget({ isPreview, mode }: ConfigContext) {
  return isPreview || mode === "preview";
}

function cacheBinding(context: ConfigContext) {
  // Preview builds can also have mode "production". Prefer cf's target signal.
  const preview = isPreviewTarget(context);
  const builds = process.env.WORKERS_CI === "1";
  const dev = { remote: false };

  if (!preview && !builds) return bindings.kv({ dev });

  if (!preview && process.env.WORKERS_CI_BRANCH !== "main") {
    throw new Error(
      "Only main may build for production. Use cf previews deploy.",
    );
  }

  const previewId = process.env.GUNITA_KV_PREVIEW_ID?.trim();
  const productionId = process.env.GUNITA_KV_PRODUCTION_ID?.trim();
  if (!previewId || !productionId) {
    const missing = [
      !previewId && "GUNITA_KV_PREVIEW_ID",
      !productionId && "GUNITA_KV_PRODUCTION_ID",
    ].filter(Boolean);
    throw new Error(
      `Missing or blank ${preview ? "preview" : "production"} build variables: ${missing.join(", ")}. Check Build variables and secrets for this target.`,
    );
  }
  if (previewId.toLowerCase() === productionId.toLowerCase()) {
    throw new Error(
      "Set distinct GUNITA_KV_PREVIEW_ID and GUNITA_KV_PRODUCTION_ID build variables.",
    );
  }
  return bindings.kv({ id: preview ? previewId : productionId, dev });
}

function persistenceTarget(context: ConfigContext) {
  if (isPreviewTarget(context)) return "preview";
  // cacheBinding rejects Workers Builds outside main for this target.
  if (process.env.WORKERS_CI === "1") return "production";
  // Local production-mode builds and dry runs must never select live secrets.
  return context.mode === "development" ? "development" : "disabled";
}

// Miniflare only imports declared secrets. Never embed their values in build output.
function ownerBindings(context: ConfigContext) {
  const target = persistenceTarget(context);
  const preview = target === "preview";
  if (target === "disabled") return { APP_ENV: bindings.text(target) };
  const local = target === "development";
  const keys = ["DATABASE_URL", "EMAIL_CHALLENGE_SECRET"];
  if (local || preview) keys.push("APP_URL", "NEON_DEVELOPMENT_HOST");
  else keys.push("NEON_PRODUCTION_HOST");
  if (local) keys.push("ALLOW_LOCAL_FORMS");
  if (!local || process.env.DEARBLOOM_LOCAL_TURNSTILE === "1")
    keys.push("TURNSTILE_SITE_KEY", "TURNSTILE_SECRET_KEY");
  // cf preserves remote Worker secrets. Declaring optional mail here for
  // remote targets would make missing Resend credentials block deployment.
  if (local) {
    const mail = loadEnv("development", process.cwd(), "RESEND_");
    const required = [
      "RESEND_API_KEY",
      "RESEND_FROM_EMAIL",
      "RESEND_TEST_RECIPIENT",
    ];
    if (required.every((key) => mail[key]?.trim())) keys.push(...required);
  }
  return {
    APP_ENV: bindings.text(target),
    ...(preview ? { PREVIEW_VERSION: bindings.versionMetadata() } : {}),
    ...Object.fromEntries(keys.map((key) => [key, bindings.secret()])),
  };
}
export default defineConfig((context) => {
  const production =
    !isPreviewTarget(context) &&
    (context.mode === "production" || process.env.WORKERS_CI === "1");
  const reminders =
    persistenceTarget(context) === "production" &&
    process.env.DEARBLOOM_REMINDERS === "1";
  return {
    worker: defineWorker({
      name: "dearbloom",
      // A preview build can also use Vite production mode. Never attach the live domain there.
      ...(production && {
        domains: [productionDomain],
        workersDev: false,
        previewUrls: true,
      }),
      entrypoint: "./src/worker.ts",
      ...(reminders && {
        triggers: [
          triggers.scheduled({ schedule: "* * 24-31 12 *" }),
          triggers.scheduled({ schedule: "* * 1-2 1 *" }),
        ],
      }),
      compatibilityDate: "2026-12-25",
      assets: {
        htmlHandling: "none",
        notFoundHandling: "none",
        runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
      },
      env: {
        ...ownerBindings(context),
        REMINDERS_ENABLED: bindings.text(reminders ? "1" : "0"),
        // Match the Dashboard text variable.
        ...(production && {
          APP_URL: bindings.text(`https://${productionDomain}`),
        }),
        ASSETS: bindings.assets(),
        VINEXT_KV_CACHE: cacheBinding(context),
      },
    }),
  };
});
