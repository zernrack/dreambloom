# Garden recovery credentials

Generate 30 independent symbols from a 32-character alphabet with Web Crypto (150 bits). Accept ASCII case differences, spaces and dashes. Reject ambiguous replacements. Each garden has one unique active SHA-256 digest in ownership. Keep a random revision and rotation timestamp. No plaintext history is retained. Never put a secret in URLs, storage, telemetry, shared caches, email or scene data.

Successful redemption replaces the digest and revision and issues a fresh garden-only session in the same SQL statement. Under contention only the transaction matching the current digest wins. Authenticated replacement checks the previous revision to prevent repeated rotation by retries. Replacing the digest revokes the old code, without revoking unrelated device sessions.

The creation, redemption and replacement responses show the new code once with a copy button. Save it privately before continuing. Browser clipboard history can retain copied text. If the response disappears, use a still-authorized device or linked email to replace the code. Losing the last session and code without verified email can permanently lose the garden. Support must never infer ownership from contact text.
