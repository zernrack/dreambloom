# Private owner credentials and session lifecycle

## Ownership and session lifecycle

- Generate opaque owner credentials and session tokens with a cryptographically secure generator. Separate them from public IDs, store secure digests of high-entropy tokens where feasible, and never embed reusable owner credentials in public URLs, share images, analytics, logs, error details or rendered scene metadata.
- Use secure, HTTP-only cookies for sessions (Secure in production), appropriate SameSite/path settings, and explicit expiration. Define renewal, revocation and replacement behavior; avoid permanent unbounded sessions. Document any localhost-only cookie behavior.
- Return sensitive credentials only through the intended private setup flow, and avoid retaining plaintext in browser storage. Reject unauthenticated operations rather than treating a public slug as a fallback.
- Require server-side ownership verification for each private read, edit, report-management operation and deletion. Scope database lookups to the verified garden; reject cross-garden ID substitution.
- Apply Origin/CSRF protections as appropriate for authenticated mutations. Use allowlisted redirect destinations if any are needed. Set private/no-store behavior for ownership and authentication responses.
- When garden creation or planting is performed, enforce input limits, server-validated placement and retry safety. Use database constraints or atomic operations to prevent duplicates or race conditions. Never trust client-reported owner IDs, sender status, or flower state.

## Test the implemented lifecycle

Verify missing, wrong-garden, expired and revoked sessions, invalid/oversized inputs, CSRF controls, retry/duplicates, safe cookie settings, and no leaked credentials or sealed content in serialized responses or cache. Choose and document actual expiry and rotation settings when the relevant task implements them; do not assume a value merely because an example exists.

## Shared cache policy

Never put sessions, owner credentials or authorization results in shared caches. Check revocation against authoritative state on every private request so a stale KV replica cannot prolong access. See `docs/architecture/cache-policy.md`.

## Persistent ownership

Keep garden and identity scopes exclusive. Rotate on creation, proof and recovery. Reject expired, revoked or wrong-scope credentials on every private operation. Logout revokes the browser session.

Omit cookies on guest requests. Require the configured origin, durable budgets and a fresh plant proof on remote new writes. Never issue a guest session.

Public reads omit credentials and must never issue sessions. See [Public access boundaries](public-access-boundaries.md).

Discard private content on session changes and ignore late results after leaving. See [Message access control](message-access-control.md).

Drop old previews on session notifications and recheck scope. See [Owner card authorization](share-export-authorization.md).

Apply [Authorization, rate limits and Turnstile](security-hardening.md) when reviewing session lifecycle.

At release, check [production identity checks](security-hardening.md).
