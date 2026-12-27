# Passwordless garden ownership

A creator supplies a contact email. Verification is optional. Visitors do not supply one. Passwords, public profiles and ownership transfer remain outside the product.

## Creation and authority

The POST handler in `src/app/api/owner/route.ts` runs strict commands through `src/features/ownership`. It limits decoded requests to 16 KiB, requires JSON, matching APP_URL origin and Host, rejects cross-site fetches, and returns private no-store JSON. Use a trusted proxy that preserves Host. The Worker must set the client IP itself. Never trust forwarded addresses from an untrusted direct origin.

A creation form generates one UUID for its submissions. The server validates the garden, contact, locale and season, computes the future UTC instant and batches four Neon HTTP statements. They insert the garden, establish its private ownership, revoke the presented browser session and issue its replacement. An existing unexpired identity session for that exact email can explicitly create a linked garden. Otherwise create independent ownership. Unique creation key conflicts roll back the entire batch. A retry cannot retrieve a previously shown code. Check My gardens before starting a fresh form after an uncertain result.

## Session matrix

| Proof                                                      | Session      | Allowed                                                                                                        |
| ---------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------- |
| New independent garden or private code                     | One garden   | View and edit that garden, rotate its credential, correct its still-unverified contact and verify that contact |
| Verified association, verified recovery or linked creation | One identity | Manage gardens explicitly linked to that identity, add linked gardens                                          |
| Public invite, candidate email or locale                   | None         | No management                                                                                                  |

Each session has a 256-bit random cookie and only its SHA-256 digest in Neon. The database requires exactly one scope foreign key. Match an active session against the garden or its associated identity on each protected operation. The invite selects a target within that scope. A garden session on a linked garden cannot use association to upgrade or change the verified address.

Session cookies are host-only, HttpOnly, SameSite=Lax and Path=/ with Secure and the __Host- prefix on HTTPS. The default absolute lifetime is 30 days. Login, recovery and creation replace the current browser cookie and revoke its old session. Other devices remain active until logout or expiry. One browser holds one active scope. Save the first garden code before creating an unrelated second one. A second tab can change that scope, so reload before switching owners. No sliding renewal. Logout revokes on the server. Enforce fresh checks even when a previously rendered screen is still visible.

Use [garden codes](recovery-credentials.md) or [verified email](email-verification.md). Neither bypasses [the reveal policy](reveal-policy.md). See [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

After recovery, recheck the current scope and clock for each read. A single-garden key cannot expose sibling gardens. See [individual reveal](../architecture/reveal-engine.md).
