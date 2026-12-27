import "server-only";
// The Vite build resolves this module to cloudflare:workers.
export const env = process.env;
export const workerRuntime = false;
