# Ownership trust boundaries and public contributions

## Establish the trust boundaries

Read AGENTS.md, the assigned task, existing schema/migrations, server services, environment and security utilities, tests, and installed runtime documentation. Preserve the account-free product. Do not introduce account registration, passwords, guest email requirements, or a new infrastructure provider.

Model three distinct actors: public/guest, authorized garden owner, and the trusted server. A public garden slug or flower ID identifies an object; it never proves ownership. Anonymous sender choice affects display only, not validation or abuse enforcement.

Use the existing Neon/Drizzle server-only data layer and Cloudflare Workers runtime. Keep secrets, private payloads and storage operations outside Client Components. Keep API/route handlers thin; validate with Zod and delegate policy to server services/selectors. Use `dearbloom-new-year-reveal` when message retrieval is involved and `dearbloom-quality-gate` for code changes.

## Public contributions and deletion

Validate flower type, message length, optional sender, and public garden status on the server. Render text safely, avoid HTML interpretation, and keep private messages out of public scene payloads. Apply rate limits to guest submissions and recovery; validate Turnstile on the server when required. Preserve authorized owner deletion and content reporting within task scope; avoid exposing report text or sender metadata unnecessarily. Define deletion effects for active sessions, recovery tokens and related contributions; do not silently leak deleted records through cache or exports.

## Access matrix

Keep one server authorization path for each private read and mutation. Public guests may view only safe garden metadata and, when implemented, submit text contributions to eligible gardens. Only a verified owner may manage that garden. The separate reveal policy additionally controls message content access before and after the stored instant. Cross-garden or revoked/expired access is denied. Public slugs and anonymous mode never confer privileges. Keep the full owner and public DTOs separate. Use safe error responses and test object-level authorization.

## Shared cache policy

Check authoritative server state on every private operation. Public IDs never authorize private reads. Keep ownership decisions out of KV and bypass framework and shared HTTP caching for all owner responses. See `docs/architecture/cache-policy.md`.

A 3D visual ID and raycast hit identify only a public object. Neither grants access to an owner operation.


## Living garden

A Garden Keeper preset is public decoration, never an owner credential or presence signal. A porch visit grants no private access. Require separate server authorization for future edits and allow only explicitly public greeting content.

## International gardens

Keep public projections separate from private messages and account-free credential digests. Locale grants no access. Bind ownership atomically during creation. Use only pinned development resources and isolated test schemas outside production. Follow `docs/security/privacy-boundaries.md`.

## Persistent ownership

An email match never links independent gardens. Link only with current garden authority and fresh inbox proof, or explicit creation from that verified scope. Review cross-owner selectors and writes against `docs/security/ownership-and-recovery.md`.

A valid invite allows guest planting without identity. Apply the same rules to owners in the visitor flow. Follow [guest protections](../../../../docs/security/contribution-security.md).

Unverified owners with scoped sessions can share immediately. See [Public access boundaries](public-access-boundaries.md).

A verified identity can have eligible and sealed gardens simultaneously. See [Message access control](message-access-control.md).

Test both garden and identity scope on the card command. See [Owner card authorization](share-export-authorization.md).

Apply [Authorization, rate limits and Turnstile](security-hardening.md) when reviewing ownership model.

See [Audio privacy](audio-privacy.md) for ownership model.

At release, check [production identity checks](security-hardening.md).
