# Guest request boundary

A public invitation permits exploration and planting until the stored instant. A guest never needs email. Ignore owner cookies and grant no identity, private read, recovery or management power. Both ownership scopes remain unable to read notes. Sealing means restricted server access. There is no end-to-end encryption claim.

- Accept same-origin JSON only, with exact host, HTTPS outside local development, strict schema, fatal UTF-8 decoding and a 16 KiB streamed limit. Reject extra keys and arbitrary scene coordinates. Preserve Unicode plain text including line breaks. Keep the existing database limits of 500 code points for the note and 48 for a signature. Blank signatures must be omitted or null. Anonymous mode submits null.
- Use the existing durable Neon sliding windows. Limit valid planting attempts to 30 per 600 seconds per client, including retries. Use the Cloudflare client header only with Worker metadata, otherwise a shared bucket. After proof, admit 60 new attempts per garden per minute. Shared networks can reach these limits. Review production traffic before changing them. Budget rows contain hashed keys and bounded timestamp arrays. Review retention before launch.
- Require [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) for new writes with the exact APP_URL hostname and action plant. Refresh the widget on failure. Only explicit loopback development can use ALLOW_LOCAL_FORMS=yes. Missing remote keys block new writes. Resend is independent.
- Keep request bodies, signature, challenge tokens, SQL arguments and driver errors out of logs, traces and diagnostics. Disable body capture at the edge. Never include private text in responses, HTML, RSC, metadata, social assets, renderer props or caches. Use recognizable synthetic canaries in isolated tests.

See the [acceptance and replay rules](../architecture/contribution-engine.md) and [reveal policy](reveal-policy.md).
