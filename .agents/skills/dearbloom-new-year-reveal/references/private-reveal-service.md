# Private reveal and trusted time

Read one selected flower with the current session and database clock. At equality the planting predicate becomes false and reading becomes eligible. No worker, bulk release, unlock flag, read receipt or end date is needed. Never infer eligibility across gardens. Keep the body only in the active reader and apply no-store on every response.

See [individual reveal](../../../../docs/architecture/reveal-engine.md) for the query, private response and reading lifecycle.

Keep the card projection independent of private reads and read history. See [Availability and keepsakes](post-reveal-sharing.md).

Apply [Private read checks](reveal-security-checklist.md) when reviewing private reveal service.

See [Reveal sound design](reveal-sound-design.md) for private reveal service.

At release, check [production reveal boundaries](production-reveal-readiness.md).
