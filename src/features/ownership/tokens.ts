import "server-only";
const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
const encode = (text: string) => new TextEncoder().encode(text);
export const token = () =>
  hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
export const digest = async (value: string) =>
  hex(await crypto.subtle.digest("SHA-256", encode(value)));
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function recoveryCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(30)),
    (byte) => alphabet[byte & 31],
  )
    .join("")
    .match(/.{5}/g)!
    .join("-");
}
export function normalize(value: string) {
  if (!/^[a-zA-Z2-9 -]+$/.test(value)) return "";
  const raw = value.replace(/[ -]/g, "").toUpperCase();
  return /^[A-HJ-NP-Z2-9]{30}$/.test(raw) ? raw : "";
}
export function otp() {
  let result = "";
  while (result.length < 6) {
    for (const n of crypto.getRandomValues(new Uint8Array(8))) {
      if (n < 250) result += n % 10;
      if (result.length === 6) break;
    }
  }
  return result;
}
export async function mac(secret: string, ...parts: string[]) {
  const key = await crypto.subtle.importKey(
    "raw",
    encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(
    await crypto.subtle.sign("HMAC", key, encode(JSON.stringify(parts))),
  );
}
