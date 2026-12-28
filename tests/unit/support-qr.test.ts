import { expect, test, vi, afterEach } from "vitest";
import { qrBuildDigest, supportQr, supportQrUrl } from "@/lib/env/support-qr";
test("optional support permits a public image path only", () => {
  const valid = "https://assets.example.org/tips/receive-v1.png";
  expect(supportQrUrl(valid)).toBe(valid);
  for (const value of [
    undefined,
    "",
    "http://example.org/a.png",
    valid + "?token=test",
    valid + "#data",
    valid + "; script-src *",
    "https://user:secret@example.org/a.png",
    "https://example.org/../a.png",
    "https://example.org/code.svg",
    "javascript:alert(1)",
  ])
    expect(supportQrUrl(value)).toBeNull();
});

import { verifiedQr } from "@/lib/verified-qr";
import { createHash } from "node:crypto";
const src = "https://assets.example.org/qr.png";
const original = "approved fixture";
const sha256 = createHash("sha256").update(original).digest("hex");
afterEach(() => {
  vi.unstubAllGlobals();
});
test("no unpinned or malformed image configuration", () => {
  expect(supportQr(src, sha256.toUpperCase())).toEqual({ src, sha256 });
  for (const value of [
    undefined,
    "",
    sha256.slice(1),
    "z".repeat(64),
    sha256 + ";",
  ])
    expect(supportQr(src, value)).toBeNull();
  expect(supportQr("http://example.org/a.png", sha256)).toBeNull();
});
test("only the pinned bytes can be displayed", async () => {
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(original, { headers: { "Content-Type": "image/png" } }),
    );
  vi.stubGlobal("fetch", mock);
  const run = () => verifiedQr({ src, sha256 }, new AbortController().signal);
  expect(await (await run()).text()).toBe(original);
  expect(mock).toHaveBeenCalledWith(
    src,
    expect.objectContaining({
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    }),
  );
  for (const [data, type] of [
    ["replacement", "image/png"],
    [original, "text/html"],
    ["x".repeat(2097153), "image/png"],
    ["", "image/jpeg"],
  ]) {
    mock.mockResolvedValueOnce(
      new Response(data, { headers: { "Content-Type": type } }),
    );
    await expect(run()).rejects.toThrow();
  }
});

test("build extracts one QR pin without shipping local paths", () => {
  for (const input of [
    sha256,
    " " + sha256 + "  /private/example/qr code.png\n",
    sha256 + " *qr.png",
  ])
    expect(qrBuildDigest(input)).toBe(sha256);
  for (const input of [
    undefined,
    "",
    sha256 + ";",
    sha256 + "  a.png\n" + sha256 + "  b.png",
    sha256.slice(1),
  ])
    expect(qrBuildDigest(input)).toBe("");
});
