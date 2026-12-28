// A single public, versioned image. Reject signed URLs and CSP separators.
export function supportQrUrl(value: string | undefined) {
  if (
    !value ||
    value.length > 512 ||
    !/^https:\/\/(?:[a-z0-9-]+\.)+[a-z]{2,63}\/(?:[a-z0-9_-]+\/)*[a-z0-9_-][a-z0-9._-]*\.(?:png|jpe?g|webp)$/i.test(
      value,
    )
  )
    return null;
  return value;
}

export function supportQr(url: string | undefined, sha256: string | undefined) {
  const src = supportQrUrl(url);
  if (!src || !sha256 || !/^[a-f0-9]{64}$/i.test(sha256)) return null;
  return { src, sha256: sha256.toLowerCase() };
}

// Accept a single macOS shasum line, but never embed its filename in client code.
export function qrBuildDigest(value: string | undefined) {
  const match = /^([a-f0-9]{64})(?: [ *][^\r\n]+)?$/i.exec(value?.trim() ?? "");
  return match?.[1].toLowerCase() ?? "";
}
