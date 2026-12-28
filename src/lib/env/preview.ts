// Use the Cloudflare version binding, never request or forwarding headers.
// An explicit preview alias takes precedence over a version URL.
export function previewOrigin(version: unknown) {
  if (!version || typeof version !== "object" || !("id" in version)) return;
  const id = version.id;
  if (
    typeof id !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id)
  )
    return;
  return `https://${id.slice(0, 8)}-dearbloom.rackhold.workers.dev`;
}
