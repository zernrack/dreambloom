# Recovery credentials

See `docs/security/recovery-credentials.md`. Issue 150-bit grouped keys. Store only the active digest. Serialize redemption and compare revisions for replacement. Never email keys.

Never accept a recovery key as an open request. See [Message access control](message-access-control.md).

Apply [Authorization, rate limits and Turnstile](security-hardening.md) when reviewing recovery credentials.

At release, check [production identity checks](security-hardening.md).
