# Transactional mail

The server-only Resend HTTP adapter uses Worker-compatible fetch and English or Filipino HTML and text templates. It sends a verification challenge on request, an access challenge only for a linked identity, and a generic protection confirmation after linking. Never include garden details in challenge mail. No reusable codes, message contents or session links. No outbound call during garden creation.

A provider acceptance is not delivery. Retry at most once on server failure or an ambiguous four-second timeout, with the identical body and [idempotency key](https://resend.com/docs/dashboard/emails/idempotency-keys). A 4xx, including a rate limit, stops that request. No plaintext queue. Failed verification delivery can be retried after cooldown. Recovery intentionally hides provider and eligibility results. A failed confirmation cannot undo proof. Background delivery is best effort.

Configure sending-only keys separately for development and production. In nonproduction only the exact RESEND_TEST_RECIPIENT may receive mail. Verify the sender domain and disable open and click tracking in Resend. Review [Resend](https://resend.com/docs), [Cloudflare DNS setup](https://resend.com/docs/guides/dns/cloudflare) and [Turnstile](https://developers.cloudflare.com/turnstile/). No keys, domains, widget or DNS records are provisioned by this repository.
