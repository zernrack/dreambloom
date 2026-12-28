import { expect, test } from "vitest";
import { supportQrUrl } from "@/lib/env/support-qr";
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
