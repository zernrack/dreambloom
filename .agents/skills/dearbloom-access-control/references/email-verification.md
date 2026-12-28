# Email verification

Follow `docs/security/email-verification.md`. Separate purposes and flows, lock garden authority, version corrected contacts and bind keyed OTP digests to the challenge. Never reuse verification for another garden.

Apply [Authorization, rate limits and Turnstile](security-hardening.md) when reviewing email verification.

At release, check [production identity checks](security-hardening.md).
