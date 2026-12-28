import "server-only";
import { env as bindings } from "cloudflare:workers";
import { previewOrigin } from "./preview";

export const env =
  bindings.APP_ENV === "preview" && !bindings.APP_URL
    ? { ...bindings, APP_URL: previewOrigin(bindings.PREVIEW_VERSION) }
    : bindings;
export const workerRuntime = true;
