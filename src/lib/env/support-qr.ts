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
