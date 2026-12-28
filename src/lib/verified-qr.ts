// Hash the same bytes used for display. Never fall back to the remote URL.
export async function verifiedQr(
  { src, sha256 }: { src: string; sha256: string },
  signal: AbortSignal,
) {
  const response = await fetch(src, {
    signal,
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store",
  });
  const type = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (
    !response.ok ||
    !response.body ||
    !type ||
    !["image/png", "image/jpeg", "image/webp"].includes(type)
  )
    throw new Error("Invalid QR response");
  const reader = response.body.getReader();
  const parts: Uint8Array<ArrayBuffer>[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 2 * 1024 * 1024) {
      await reader.cancel();
      throw new Error("QR image too large");
    }
    parts.push(value);
  }
  const image = new Blob(parts, { type });
  const digest = await crypto.subtle.digest(
    "SHA-256",
    await image.arrayBuffer(),
  );
  const actual = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  if (!size || actual !== sha256) throw new Error("Invalid QR image");
  return image;
}
