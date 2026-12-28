---
name: dearbloom-new-year-reveal
description: Implement and verify Dearbloom's server-authoritative New Year's Day countdown, sealed flower visibility, owner-only reveal, UTC/timezone conversion, accessible opening flow, and private response/cache boundaries. Use for countdowns, reveal endpoints or pages, locked states, timezone and clock bugs, access-at-midnight tests, animations, or changes to flower message visibility. Validate per-garden IANA schedules and visitor-local display. Separate email proof from reveal eligibility. Enforce the planting deadline.
---

# Dearbloom New Year Reveal

## Release review

[Production reveal boundaries](references/production-reveal-readiness.md) applies during the feature freeze.

## Start here

Read the nearest AGENTS.md, assigned task, current implementation and the relevant sections of the shared baseline at `docs/standards/dearbloom-baseline.md` (paths from the repository root). Treat approved documentation, code contracts, and tests as sources of truth; disclose discrepancies. Follow task scope and security rules.

## Workflow

1. Inspect ownership contracts, stored reveal instant, runtime behavior and relevant task scope.
2. Read reveal-policy; enforce server authorization plus trusted clock comparison; keep public data safe even after unlock.
3. Use existing/configured timezone settings and persist resolved UTC timestamps; do not change stored dates silently.
4. Use `dearbloom-access-control` for authorization, `dearbloom-art-direction` and Lavish for major reveal UI changes.
5. Read boundary-test-matrix, test the relevant time and authorization boundaries, and use `dearbloom-quality-gate`.

## Reference routing

- [Reveal sound design](references/reveal-sound-design.md)

- [Private read checks](references/reveal-security-checklist.md)

- [Availability and keepsakes](references/post-reveal-sharing.md)

- [Private reveal and trusted time](references/private-reveal-service.md)

- [Public countdown](references/public-countdown.md)


Read only the references needed for the task, starting with the indicated primary reference.

- [reveal-policy.md](references/reveal-policy.md): default, server access rule, cache safety and countdown/reveal UI
- [boundary-test-matrix.md](references/boundary-test-matrix.md): time/actor matrix, client clock, unauthorized access and cache checks

## Shared project documents

- `docs/architecture/cache-policy.md` — shared caching boundaries and verification.
- `docs/standards/dearbloom-baseline.md` — initial season policy.
- `docs/security/privacy-boundaries.md` and `docs/security/reveal-policy.md` — approved data/access and reveal contracts when established.
- Existing schema and authorization services — persisted reveal timestamps and owner sessions.

Resolve these paths from the repository root. If a document is not yet created, use the shared baseline and current code; record missing decisions and only establish approved documentation within task scope. Do not invent implementation or approval.
