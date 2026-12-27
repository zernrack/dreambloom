// Loaded only in the test Next server. No real Resend key or outbound mail.
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.hostname !== "api.resend.com") return original(input, init);
  const content = await new Request(input, init).json();
  const otp = content.text.match(/\b\d{6}\b/)?.[0];
  if (otp) process.send({ otp });
  return Response.json({ id: "mock" });
};
